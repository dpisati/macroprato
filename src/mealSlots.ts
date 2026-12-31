// Persistent slot IDs 0–5 belong to the original schedule.
export const mainSlots = [0, 2, 4, 6, 7, 8];
export const snackSlotsByPriority = [3, 1, 5];
export const maxMeals = mainSlots.length;
export const maxSnacks = snackSlotsByPriority.length;
export const maxDaily = maxMeals + maxSnacks;
export const isSnack = (slot: number) => snackSlotsByPriority.includes(slot);
