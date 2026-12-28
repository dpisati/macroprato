// Exercise the shared menu through the same controls used by a visitor.
export async function chooseOption(trigger, value) {
  await trigger.click();
  const menu = trigger.page().locator(".multi-options:visible");
  await menu
    .locator('[role=menuitemradio][data-value="' + value + '"]')
    .click();
  await menu.waitFor({ state: "hidden" });
}
