import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * DESIGN.md · globals.css · 토스 스타일 토큰이 어긋나지 않게 지키는 테스트.
 * 1) 라이트/다크가 같은 토큰 집합을 갖는지
 * 2) @theme inline이 모든 색 토큰을 Tailwind에 노출하는지
 * 3) OS 다크 모드(prefers-color-scheme)로 테마를 자동 전환하지 않는지
 * 4) 본문 텍스트가 WCAG AA(4.5:1)를 넘는지, 버튼 라벨이 3:1을 넘는지
 */

const CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

function block(selector: string): string {
  const start = CSS.indexOf(selector);
  if (start < 0) throw new Error(`선택자를 찾지 못했습니다: ${selector}`);
  const open = CSS.indexOf("{", start);
  const close = CSS.indexOf("}", open);
  return CSS.slice(open + 1, close);
}

function vars(selector: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const match of block(selector).matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    map.set(match[1] as string, (match[2] as string).trim());
  }
  return map;
}

const light = vars(":root {");
const dark = vars("\n.dark {");

function luminance(hex: string): number {
  const value = hex.replace("#", "").trim();
  const full =
    value.length === 3
      ? value
          .split("")
          .map((char) => char + char)
          .join("")
      : value;
  const channels = [0, 2, 4].map((offset) => Number.parseInt(full.slice(offset, offset + 2), 16) / 255);
  const [r, g, b] = channels.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

function get(map: Map<string, string>, name: string): string {
  const value = map.get(name);
  if (!value) throw new Error(`토큰이 없습니다: --${name}`);
  if (!value.startsWith("#")) throw new Error(`hex 색상이 아닙니다: --${name}=${value}`);
  return value;
}

describe("디자인 토큰 구조", () => {
  it("라이트와 다크가 동일한 토큰 집합을 가진다", () => {
    expect([...light.keys()].sort()).toEqual([...dark.keys()].sort());
    expect(light.size).toBeGreaterThan(20);
  });

  it("@theme inline이 모든 색 토큰을 Tailwind에 노출한다", () => {
    const theme = block("@theme inline {");
    const mappings = [...theme.matchAll(/--color-([\w-]+):\s*var\(--([\w-]+)\);/g)];
    expect(mappings.length).toBeGreaterThanOrEqual(19);

    for (const [, , target] of mappings) {
      expect(light.has(target as string), `라이트에 --${target} 없음`).toBe(true);
      expect(dark.has(target as string), `다크에 --${target} 없음`).toBe(true);
    }
  });

  it("라이트/다크 색상 값이 hex 형식이다", () => {
    for (const [name, value] of light) {
      if (name.startsWith("shadow") || name.startsWith("radius")) continue;
      expect(value, `--${name}`).toMatch(/^#[0-9a-fA-F]{3,8}$/);
    }
  });

  it("OS 다크 모드(prefers-color-scheme)로 테마를 자동 전환하지 않는다", () => {
    // 라이트 카드 위에 흰 글씨가 덮이는 사고를 막기 위한 불변 조건.
    expect(CSS).not.toMatch(/@media\s*\(prefers-color-scheme:\s*dark\)/);
    expect(CSS).not.toMatch(/color-scheme:\s*light dark/);
  });
});

describe("명암비 — 본문 텍스트 (WCAG AA 4.5:1)", () => {
  const PAIRS: [string, string][] = [
    ["fg", "bg"],
    ["fg", "surface"],
    ["muted", "bg"],
    ["muted", "surface"],
    ["subtle", "surface"],
    ["brand-strong", "bg"],
    ["brand-strong", "surface"],
    ["hero-fg", "hero"],
    ["hero-muted", "hero"],
    ["danger", "bg"],
    ["positive", "bg"],
    ["warning", "bg"],
    ["info", "bg"],
  ];

  for (const [foreground, background] of PAIRS) {
    it(`라이트: ${foreground} / ${background}`, () => {
      const ratio = contrast(get(light, foreground), get(light, background));
      expect(ratio, `${foreground}/${background} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
    });

    it(`다크: ${foreground} / ${background}`, () => {
      const ratio = contrast(get(dark, foreground), get(dark, background));
      expect(ratio, `${foreground}/${background} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe("명암비 — 버튼 라벨 (3:1 이상)", () => {
  /**
   * 토스 블루(#3182f6) 위의 흰 라벨은 3.7:1이다. 본문 기준(4.5:1)에는 못 미치지만,
   * 15px 이상 굵은 CTA 라벨과 아이콘 조합이라 WCAG 1.4.11(비텍스트 3:1) 수준을
   * 지키도록 관리한다. 본문 텍스트에는 brand를 쓰지 않고 brand-strong(4.9:1)을 쓴다.
   */
  for (const [name, map] of [
    ["라이트", light],
    ["다크", dark],
  ] as const) {
    it(`${name}: brand-fg / brand`, () => {
      const ratio = contrast(get(map, "brand-fg"), get(map, "brand"));
      expect(ratio).toBeGreaterThanOrEqual(3);
    });
    it(`${name}: accent-fg / accent`, () => {
      const ratio = contrast(get(map, "accent-fg"), get(map, "accent"));
      expect(ratio).toBeGreaterThanOrEqual(3);
    });
    it(`${name}: brand / surface (버튼 면 식별)`, () => {
      const ratio = contrast(get(map, "brand"), get(map, "surface"));
      expect(ratio, `brand/surface = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(3);
    });
  }
});
