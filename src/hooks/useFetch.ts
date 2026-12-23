import { useEffect, useEffectEvent, useRef, useState } from "react";

type UseFetchOptions<U> = {
  skip?: boolean;

  /** When `skip` is true, reset `data`, `error`, and `isLoading` instead of keeping the last result. Defaults to true. */
  clearOnSkip?: boolean;

  /** An error message to log to the console if the fetch fails. */
  errorMessage?: string;

  /** Called synchronously right before each fetch starts. */
  onStart?: () => void;
  onSuccess?: (data: U) => void;
  onError?: (error: unknown) => void;
  onFinally?: () => void;
};

const useFetch = <TArgs extends readonly unknown[], U>(
  fetcher: (...args: TArgs) => Promise<U>,
  args: TArgs,
  {
    skip,
    clearOnSkip = true,
    errorMessage,
    onStart,
    onSuccess,
    onError,
    onFinally,
  }: UseFetchOptions<U> = {},
) => {
  const [data, setData] = useState<U | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [isLoading, setIsLoading] = useState(!skip);

  const fetchTokenRef = useRef(0);
  const stableArgs = useShallowStableArray(args);

  const runFetch = useEffectEvent((...callArgs: TArgs) => fetcher(...callArgs));

  const handleStart = useEffectEvent(() => {
    onStart?.();
  });

  const handleSuccess = useEffectEvent((result: U) => {
    onSuccess?.(result);
  });

  const handleError = useEffectEvent(
    (fetchError: unknown, isCancelled: boolean) => {
      // Cancelled fetches are still logged, but their error is not reported.
      if (!isCancelled) {
        setError(fetchError);
        onError?.(fetchError);
      }

      if (errorMessage) {
        console.error(errorMessage, fetchError);
      }
    },
  );

  const handleFinally = useEffectEvent(() => {
    onFinally?.();
  });

  useEffect(() => {
    if (skip) {
      if (clearOnSkip) {
        // Invalidate any in-flight request so its result can't repopulate the
        // state that is being cleared (`isLoading` is reset right below).
        fetchTokenRef.current += 1;
        setData(null);
        setError(null);
        setIsLoading(false);
      }

      return;
    }

    const token = ++fetchTokenRef.current;

    setIsLoading(true);
    setError(null);
    handleStart();

    const isCancelled = () => fetchTokenRef.current !== token;

    runFetch(...stableArgs)
      .then((result) => {
        if (!isCancelled()) {
          setData(result);
          handleSuccess(result);
        }
      })
      .catch((fetchError: unknown) => {
        handleError(fetchError, isCancelled());
      })
      .finally(() => {
        if (!isCancelled()) {
          setIsLoading(false);
          handleFinally();
        }
      });
  }, [stableArgs, skip, clearOnSkip]);

  useEffect(() => {
    // invalidate all pending in-flight requests on component unmount
    return () => {
      fetchTokenRef.current += 1;
    };
  }, []);

  return {
    data,
    setData,
    error,
    isLoading,
  };
};

export default useFetch;

const useShallowStableArray = <T extends readonly unknown[]>(value: T): T => {
  const ref = useRef(value);

  const isSame =
    ref.current.length === value.length &&
    ref.current.every((item, index) => Object.is(item, value[index]));

  if (!isSame) {
    ref.current = value;
  }

  return ref.current;
};
