const { test, expect } = require('@playwright/test');

const APP_URL = 'file:///C:/Users/yelow/Desktop/VibeCoding/study-06/index.html';

test.beforeEach(async ({ page }) => {
  await page.goto(APP_URL);
  // localStorage 초기화 — 매 테스트마다 깨끗한 상태에서 시작
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test.describe('쇼핑리스트 앱 테스트', () => {

  test('초기 상태: 빈 리스트 메시지가 보여야 한다', async ({ page }) => {
    await expect(page.locator('#empty')).toBeVisible();
    await expect(page.locator('#empty')).toHaveText('항목이 없습니다. 위에서 추가해 보세요!');
    await expect(page.locator('#list li')).toHaveCount(0);
  });

  test('아이템 추가: 버튼 클릭으로 추가', async ({ page }) => {
    await page.fill('#itemInput', '우유');
    await page.click('.input-row button');

    await expect(page.locator('#list li')).toHaveCount(1);
    await expect(page.locator('.item-text')).toHaveText('우유');
    await expect(page.locator('#empty')).toBeHidden();
  });

  test('아이템 추가: Enter 키로 추가', async ({ page }) => {
    await page.fill('#itemInput', '계란');
    await page.press('#itemInput', 'Enter');

    await expect(page.locator('#list li')).toHaveCount(1);
    await expect(page.locator('.item-text')).toHaveText('계란');
  });

  test('아이템 추가: 빈 입력은 추가되지 않아야 한다', async ({ page }) => {
    await page.fill('#itemInput', '');
    await page.click('.input-row button');

    await expect(page.locator('#list li')).toHaveCount(0);
    await expect(page.locator('#empty')).toBeVisible();
  });

  test('아이템 추가: 공백만 있는 입력은 추가되지 않아야 한다', async ({ page }) => {
    await page.fill('#itemInput', '   ');
    await page.click('.input-row button');

    await expect(page.locator('#list li')).toHaveCount(0);
  });

  test('여러 아이템 추가', async ({ page }) => {
    const items = ['사과', '바나나', '빵'];

    for (const item of items) {
      await page.fill('#itemInput', item);
      await page.press('#itemInput', 'Enter');
    }

    await expect(page.locator('#list li')).toHaveCount(3);

    const texts = page.locator('.item-text');
    await expect(texts.nth(0)).toHaveText('사과');
    await expect(texts.nth(1)).toHaveText('바나나');
    await expect(texts.nth(2)).toHaveText('빵');
  });

  test('아이템 추가 후 입력창이 비워져야 한다', async ({ page }) => {
    await page.fill('#itemInput', '두부');
    await page.press('#itemInput', 'Enter');

    await expect(page.locator('#itemInput')).toHaveValue('');
  });

  test('체크: 아이템을 체크하면 취소선이 표시된다', async ({ page }) => {
    await page.fill('#itemInput', '우유');
    await page.press('#itemInput', 'Enter');

    // 체크 전: checked 클래스 없음
    await expect(page.locator('#list li').first()).not.toHaveClass(/checked/);

    // 체크박스 클릭
    await page.click('.checkbox');

    // 체크 후: checked 클래스 있음
    await expect(page.locator('#list li').first()).toHaveClass(/checked/);
  });

  test('체크: 다시 클릭하면 체크가 해제된다', async ({ page }) => {
    await page.fill('#itemInput', '우유');
    await page.press('#itemInput', 'Enter');

    // 체크
    await page.click('.checkbox');
    await expect(page.locator('#list li').first()).toHaveClass(/checked/);

    // 체크 해제
    await page.click('.checkbox');
    await expect(page.locator('#list li').first()).not.toHaveClass(/checked/);
  });

  test('삭제: 아이템을 삭제하면 리스트에서 사라진다', async ({ page }) => {
    await page.fill('#itemInput', '우유');
    await page.press('#itemInput', 'Enter');

    await expect(page.locator('#list li')).toHaveCount(1);

    await page.click('.delete-btn');

    await expect(page.locator('#list li')).toHaveCount(0);
    await expect(page.locator('#empty')).toBeVisible();
  });

  test('삭제: 여러 아이템 중 특정 아이템만 삭제', async ({ page }) => {
    const items = ['사과', '바나나', '빵'];
    for (const item of items) {
      await page.fill('#itemInput', item);
      await page.press('#itemInput', 'Enter');
    }

    // 두 번째 아이템(바나나) 삭제
    await page.locator('#list li').nth(1).locator('.delete-btn').click();

    await expect(page.locator('#list li')).toHaveCount(2);
    await expect(page.locator('.item-text').nth(0)).toHaveText('사과');
    await expect(page.locator('.item-text').nth(1)).toHaveText('빵');
  });

  test('통계: 총 개수와 완료 개수가 표시된다', async ({ page }) => {
    const items = ['사과', '바나나', '빵'];
    for (const item of items) {
      await page.fill('#itemInput', item);
      await page.press('#itemInput', 'Enter');
    }

    await expect(page.locator('#stats')).toHaveText('총 3개 · 완료 0개');

    // 첫 번째 아이템 체크
    await page.locator('.checkbox').first().click();
    await expect(page.locator('#stats')).toHaveText('총 3개 · 완료 1개');

    // 두 번째 아이템도 체크
    await page.locator('.checkbox').nth(1).click();
    await expect(page.locator('#stats')).toHaveText('총 3개 · 완료 2개');
  });

  test('데이터 유지: 새로고침 후에도 데이터가 유지된다', async ({ page }) => {
    await page.fill('#itemInput', '우유');
    await page.press('#itemInput', 'Enter');
    await page.locator('.checkbox').click();

    // 새로고침
    await page.reload();

    await expect(page.locator('#list li')).toHaveCount(1);
    await expect(page.locator('.item-text')).toHaveText('우유');
    await expect(page.locator('#list li').first()).toHaveClass(/checked/);
  });

  test('XSS 방어: HTML 태그가 텍스트로 표시된다', async ({ page }) => {
    await page.fill('#itemInput', '<script>alert("xss")</script>');
    await page.press('#itemInput', 'Enter');

    await expect(page.locator('.item-text')).toHaveText('<script>alert("xss")</script>');
    // 스크립트가 실행되지 않았으므로 아이템이 정상적으로 존재
    await expect(page.locator('#list li')).toHaveCount(1);
  });
});
