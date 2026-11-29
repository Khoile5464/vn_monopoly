import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/** Tạo ván 4 người. `humans` = số ghế người thật (từ ghế đầu), còn lại là bot. */
async function newGame(page: Page, opts: { humans: number; seed: string; rounds?: number }) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const boxes = page.getByRole('checkbox');
  for (let i = 0; i < 4; i++) {
    const shouldBeBot = i >= opts.humans;
    if ((await boxes.nth(i).isChecked()) !== shouldBeBot) await boxes.nth(i).click();
  }
  await page.getByLabel('Giới hạn số vòng').fill(String(opts.rounds ?? 40));
  await page.getByLabel('Seed').fill(opts.seed);
  await page.getByRole('button', { name: 'Bắt đầu ván' }).click();
}

test('ván toàn bot chạy tới khi kết thúc, không lỗi', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await newGame(page, { humans: 0, seed: 'e2e-bots', rounds: 8 });
  await page.getByLabel('Tốc độ bot').selectOption('0');
  await expect(page.getByRole('heading', { name: /thắng!/ })).toBeVisible({ timeout: 90_000 });
  expect(errors).toEqual([]);
});

test('E2-3: đấu giá úp chuyển tay không lộ giá người khác trước khi lật', async ({ page }) => {
  await newGame(page, { humans: 4, seed: 'e2e-auction' });
  await page.getByLabel('Tốc độ bot').selectOption('0');
  // Gieo cho tới khi có người dừng ở đất trống, rồi từ chối để mở đấu giá.
  for (let guard = 0; guard < 30; guard++) {
    const decline = page.getByRole('button', { name: /Từ chối/ });
    if (await decline.isVisible()) {
      await decline.click();
      break;
    }
    const roll = page.getByRole('button', { name: /Gieo/ });
    if (await roll.isVisible()) await roll.click();
    else await page.getByRole('button', { name: /Kết thúc lượt|đi tiếp/ }).click();
    await page.waitForTimeout(50);
  }
  const secret = 777;
  // Người đầu tiên ra giá bí mật.
  await page.getByRole('button', { name: /xem và ra giá/ }).click();
  await page.getByRole('spinbutton').fill(String(secret));
  await page.getByRole('button', { name: 'Nộp giá kín' }).click();
  // Ba người còn lại: trước khi lật, không màn hình nào được hiện con số bí mật.
  for (let i = 0; i < 3; i++) {
    await expect(page.getByText(/Đưa máy cho/)).toBeVisible();
    await expect(page.locator('body')).not.toContainText(String(secret));
    await page.getByRole('button', { name: /xem và ra giá/ }).click();
    await expect(page.locator('body')).not.toContainText(String(secret));
    await page.getByRole('button', { name: 'Bỏ qua' }).click();
  }
  // Sau khi lật: giá được công bố.
  await expect(page.locator('body')).toContainText(String(secret));
  await expect(page.getByText(/Lật giá/).first()).toBeVisible();
});

test('lưu ván: tải lại trang rồi chơi tiếp đúng trạng thái', async ({ page }) => {
  await newGame(page, { humans: 1, seed: 'e2e-resume' });
  await page.getByLabel('Tốc độ bot').selectOption('0');
  await page.getByRole('button', { name: /Gieo/ }).first().waitFor();
  await page.waitForTimeout(500);
  const cashBefore = await page.locator('.prow .cash').allTextContents();
  await page.reload();
  await page.getByRole('button', { name: /Chơi tiếp ván đang dở/ }).click();
  await expect(page.locator('.prow .cash')).toHaveText(cashBefore);
});

test('mở luật chơi và góp ý', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Xem luật chơi nhanh/ }).click();
  await expect(page.getByRole('dialog')).toContainText('ép mua lại');
  await page.getByRole('button', { name: 'Đóng ✕' }).click();
  await newGame(page, { humans: 1, seed: 'e2e-feedback' });
  await page.getByRole('button', { name: /Góp ý/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Sao chép góp ý');
});

test('E7-5 + E4-2: chơi trên điện thoại 375 px, không tràn ngang, có bảng kết quả', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await newGame(page, { humans: 1, seed: 'e2e-mobile', rounds: 4 });
  // Bảng hành động nằm ngoài bàn cờ, bấm được bằng tay. (Nút đầu tiên tuỳ ván: gieo xúc xắc,
  // hoặc ra giá nếu bot đi trước rút thẻ Đấu giá khẩn.)
  await expect(page.locator('.panel .actions button').first()).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  // Cho bot chơi thay ghế người để ván chạy tới cuối.
  await page.getByLabel('Tốc độ bot').selectOption('0');
  while (!(await page.getByRole('heading', { name: /thắng!/ }).isVisible())) {
    const legal = page.locator('.panel .actions button:not([disabled])').first();
    if (await legal.isVisible().catch(() => false)) await legal.click();
    else await page.waitForTimeout(100);
  }
  await expect(page.getByText(/Thu tiền thuê/).first()).toBeVisible();
  await expect(page.getByText('Tài sản ròng = tiền mặt')).toBeVisible();
});
