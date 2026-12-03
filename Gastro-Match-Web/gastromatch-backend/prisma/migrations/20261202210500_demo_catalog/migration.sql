BEGIN;

-- A catalogue author with sign-in disabled. No customer accounts are seeded.
INSERT INTO "User" ("name", "email", "passwordHash", "updatedAt")
VALUES ('GastroMatch Demonstração', 'catalogo-demo@gastromatch.example', 'DELETED', CURRENT_TIMESTAMP);

INSERT INTO "Category" ("name")
VALUES ('Massas'), ('Risotos'), ('Sobremesas')
ON CONFLICT ("name") DO NOTHING;

INSERT INTO "Recipe" (
  "title", "description", "instructions", "price", "prepTime", "servings", "difficulty",
  "categoryId", "authorId", "updatedAt"
)
SELECT recipe.title, recipe.description, recipe.instructions, recipe.price, recipe.minutes,
       recipe.servings, recipe.difficulty::"Difficulty", category.id, author.id, CURRENT_TIMESTAMP
FROM (VALUES
  ('Pappardelle ao molho de tomate', 'Receita de demonstração. Massa larga com molho rústico e manjericão.',
   E'1. Cozinhe o pappardelle conforme a embalagem.\n2. Refogue o alho no azeite, junte os tomates e cozinhe por 15 minutos.\n3. Misture a massa ao molho e finalize com manjericão.',
   10.00, 25, 2, 'EASY', 'Massas'),
  ('Risoto de cogumelos', 'Receita de demonstração. Risoto cremoso com cogumelos dourados.',
   E'1. Doure os cogumelos e reserve.\n2. Refogue a cebola, junte o arroz arbóreo e adicione caldo quente aos poucos, mexendo até ficar al dente.\n3. Incorpore os cogumelos e finalize com parmesão.',
   12.00, 35, 2, 'MEDIUM', 'Risotos'),
  ('Brownie de chocolate', 'Receita de demonstração. Brownie com casquinha e interior úmido.',
   E'1. Derreta o chocolate com a manteiga.\n2. Misture os ovos e o açúcar, acrescente o chocolate e incorpore a farinha.\n3. Asse a 180 °C por 20 a 25 minutos e deixe esfriar antes de cortar.',
   8.00, 35, 6, 'EASY', 'Sobremesas')
) AS recipe(title, description, instructions, price, minutes, servings, difficulty, category)
JOIN "Category" AS category ON category.name = recipe.category
JOIN "User" AS author ON author.email = 'catalogo-demo@gastromatch.example';

CREATE TEMP TABLE demo_ingredients (title text, name text, quantity text) ON COMMIT DROP;
INSERT INTO demo_ingredients VALUES
  ('Pappardelle ao molho de tomate', 'Pappardelle', '250 g'),
  ('Pappardelle ao molho de tomate', 'Tomate pelado', '400 g'),
  ('Pappardelle ao molho de tomate', 'Alho', '2 dentes'),
  ('Pappardelle ao molho de tomate', 'Azeite', '2 colheres de sopa'),
  ('Pappardelle ao molho de tomate', 'Manjericão', 'a gosto'),
  ('Risoto de cogumelos', 'Arroz arbóreo', '180 g'),
  ('Risoto de cogumelos', 'Cogumelos', '200 g'),
  ('Risoto de cogumelos', 'Cebola', '1 unidade pequena'),
  ('Risoto de cogumelos', 'Caldo de legumes', '750 ml'),
  ('Risoto de cogumelos', 'Parmesão', '50 g'),
  ('Brownie de chocolate', 'Chocolate meio amargo', '150 g'),
  ('Brownie de chocolate', 'Manteiga', '100 g'),
  ('Brownie de chocolate', 'Ovos', '2 unidades'),
  ('Brownie de chocolate', 'Açúcar', '120 g'),
  ('Brownie de chocolate', 'Farinha de trigo', '80 g');

INSERT INTO "Ingredient" ("name")
SELECT DISTINCT name FROM demo_ingredients
ON CONFLICT ("name") DO NOTHING;

INSERT INTO "RecipeIngredient" ("recipeId", "ingredientId", "quantity")
SELECT recipe.id, ingredient.id, entry.quantity
FROM demo_ingredients AS entry
JOIN "Recipe" AS recipe ON recipe.title = entry.title
JOIN "User" AS author ON author.id = recipe."authorId" AND author.email = 'catalogo-demo@gastromatch.example'
JOIN "Ingredient" AS ingredient ON ingredient.name = entry.name;

COMMIT;
