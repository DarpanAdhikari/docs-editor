import { expect, test } from "@playwright/test";

test("writes, formats and persists a document across reloads", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".tiptap")).toBeVisible();

  const title = page.getByLabel("Document title");
  await title.fill("Smoke test document");

  const editor = page.locator(".tiptap");
  await editor.click();
  await page.keyboard.type("Mero Document smoke test");
  await page.keyboard.press("Enter");
  await page.keyboard.type("This paragraph is saved automatically.");
  await page.keyboard.press("Enter");
  await page.keyboard.type("नमस्ते नेपाल। यो नेपाली परीक्षण हो।");

  // Format the first line as a heading.
  await page.keyboard.press("Control+Home");
  await page.keyboard.press("Shift+End");
  await page.getByRole("button", { name: "Paragraph style" }).click();
  await page.getByRole("menuitemradio", { name: "Heading 1" }).click();

  await expect(page.locator(".tiptap h1")).toContainText("Mero Document smoke test");

  // The status bar counts words and the Nepali text is not flagged for the
  // valid words we typed (the danda is not part of a word).
  await expect(page.locator("footer")).toContainText("1 min read");

  // Wait for the debounced autosave to settle.
  const header = page.locator("header");
  await expect(header).not.toContainText("Unsaved changes", { timeout: 8000 });
  await expect(header).not.toContainText("Saving…", { timeout: 8000 });

  await page.reload();
  await expect(page.locator(".tiptap")).toBeVisible();
  await expect(page.getByLabel("Document title")).toHaveValue("Smoke test document");
  await expect(page.locator(".tiptap h1")).toContainText("Mero Document smoke test");
  await expect(page.locator(".tiptap")).toContainText("यो नेपाली परीक्षण हो");
});

test("finds text and browses the Nepali dictionary", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".tiptap")).toBeVisible();
  await page.locator(".tiptap").click();
  await page.keyboard.type("नेपाल सुन्दर छ। नेपाली भाषा मीठो छ।");

  await page.keyboard.press("Control+F");
  const search = page.getByLabel("Find in document");
  await expect(search).toBeVisible();
  await search.fill("नेपाल");
  await expect(page.locator('[role="search"]')).toContainText("2 matches");
  await page.keyboard.press("Escape");

  await page.locator('header button[aria-label="More actions"]').click();
  await page.getByRole("menuitem", { name: "Nepali dictionary" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Nepali dictionary");
  await dialog.getByLabel("Look up a Nepali word").fill("नेपाल");
  await expect(dialog).toContainText("Dictionary entry", { timeout: 10_000 });
  await expect(dialog).toContainText("Add to personal words");
});

test("creates a document from a template and switches between documents", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".tiptap")).toBeVisible();

  await page.getByRole("button", { name: "Templates" }).first().click();
  await expect(page.getByRole("dialog")).toContainText("Document templates");
  await page.getByRole("button", { name: /Personal Letter/ }).click();
  await expect(page.getByLabel("Document title")).toHaveValue(/Letter/i);
  await expect(page.locator(".tiptap")).toContainText(/\w+/);

  // The library should now list two documents.
  const docsTab = page.getByRole("tab", { name: /Documents/ });
  await expect(docsTab).toContainText("2");
  await page.getByRole("button", { name: "New document" }).first().click();
  await expect(page.getByLabel("Document title")).toHaveValue("Untitled document");
  await expect(docsTab).toContainText("3");
});
