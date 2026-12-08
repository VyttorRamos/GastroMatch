CREATE TABLE "RecipePdf" (
    "recipeId" INTEGER NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "content" BYTEA NOT NULL,
    CONSTRAINT "RecipePdf_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
