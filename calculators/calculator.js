const recipeSelect = document.querySelector("#recipe");
const weight = document.querySelector("#weight");
const fat = document.querySelector("#fat");
const status = document.querySelector("#status");
const results = document.querySelector("#results");
const ingredients = document.querySelector("#ingredients");
const notes = document.querySelector("#notes");
const gramsPerPound = 453.59237;
const format = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
let recipes;
let copyText;

function render() {
  status.textContent = "";
  if (!weight.validity.valid) {
    results.hidden = true;
    status.textContent = "Enter a meat weight from 0.01 to 10,000 lb.";
    return;
  }

  const recipe = recipes[recipeSelect.selectedIndex];
  const grams = weight.valueAsNumber * gramsPerPound;
  const fatGrams = grams * Number(fat.value) / 100;
  const composition = `Target: ${format.format(grams - fatGrams)} g lean meat and ${format.format(fatGrams)} g fat (${fat.value}% fat).`;
  const rows = [...recipe.meat, ...recipe.ingredients].map(({ name, amount, unit }) => {
    const scaled = amount * grams / recipe.baseMeatGrams;
    const quantity = scaled > 0 && scaled < 0.01 ? "<0.01" : format.format(scaled);
    return [name, `${quantity} ${unit}`];
  });

  document.querySelector("#recipe-name").textContent = recipe.name;
  document.querySelector("#composition").textContent = composition;
  ingredients.replaceChildren(...rows.map(([name, quantity]) => {
    const row = document.createElement("tr");
    row.insertCell().textContent = name;
    row.insertCell().textContent = quantity;
    return row;
  }));

  notes.replaceChildren(...recipe.notes.map(note => {
    const item = document.createElement("li");
    item.textContent = note;
    return item;
  }));

  copyText = [
    recipe.name,
    `${weight.value} lb meat`,
    composition,
    ...rows.map(([name, quantity]) => `${name}: ${quantity}`),
    ...recipe.notes
  ].join("\n");
  results.hidden = false;
}

try {
  const response = await fetch(new URL("./recipes.json", import.meta.url));
  if (!response.ok) throw new Error(`Recipe request failed: ${response.status}`);
  recipes = await response.json();
  if (!Array.isArray(recipes) || !recipes.length || recipes.some(recipe =>
    typeof recipe.name !== "string" || !Number.isFinite(recipe.baseMeatGrams) ||
    recipe.baseMeatGrams <= 0 || !Array.isArray(recipe.meat) || !recipe.meat.length ||
    !Array.isArray(recipe.ingredients) || !Array.isArray(recipe.notes) ||
    recipe.notes.some(note => typeof note !== "string") ||
    [...recipe.meat, ...recipe.ingredients].some(item =>
      typeof item.name !== "string" || typeof item.unit !== "string" ||
      !Number.isFinite(item.amount) || item.amount < 0)
  )) throw new Error("Invalid recipe catalog");
  recipeSelect.replaceChildren(...recipes.map(recipe => new Option(recipe.name, recipe.id)));
  const defaultIndex = recipes.findIndex(recipe => recipe.id === "maple-breakfast");
  recipeSelect.selectedIndex = Math.max(0, defaultIndex);
  render();
  recipeSelect.disabled = false;
  recipeSelect.addEventListener("change", render);
  weight.addEventListener("input", render);
  fat.addEventListener("change", render);
  document.querySelector(".batch").addEventListener("submit", event => event.preventDefault());
  document.querySelector("#copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      status.textContent = "Recipe copied.";
    } catch {
      status.textContent = "Clipboard unavailable. Select the recipe text to copy it.";
    }
  });
} catch (error) {
  console.error(error);
  status.textContent = "Could not load the sausage recipes. Check recipes.json and reload.";
}
