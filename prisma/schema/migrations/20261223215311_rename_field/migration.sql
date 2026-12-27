/*
  Warnings:

  - You are about to drop the column `artistNotIncluded` on the `musical_release_special_artists` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "musical_release_special_artists" DROP COLUMN "artistNotIncluded",
ADD COLUMN     "artist_not_included" BOOLEAN NOT NULL DEFAULT false;
