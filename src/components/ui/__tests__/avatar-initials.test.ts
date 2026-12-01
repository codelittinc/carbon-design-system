import { describe, expect, it } from "vitest";
import { deriveAvatarInitials } from "../avatar-initials";

type Row = [name: string | null | undefined, email: string | null | undefined, initials: string];

const rows: Row[] = [
  ["Mary Ann Smith", null, "MS"],
  ["John Smith Jr.", null, "JS"],
  ["Henry Ford 3rd", null, "HF"],
  ["John Smith 2nd", null, "JS"],
  ["Jane Doe MBA", null, "JD"],
  ["Dr. Jane Doe", null, "JD"],
  ["Mr. John Smith", null, "JS"],
  ["Dr", null, "D"],
  ["Dr. Smith", null, "S"],
  ["Hon Kit Wong", null, "HW"],
  ["Smith, John", null, "S"],
  ["Jane Doe, CAM", null, "JD"],
  ["Jane Doe, DO", null, "JD"],
  ["Smith, John, Jr.", null, "S"],
  ["Henry 3rd", null, "H"],
  ["გიორგი ბერიძე", null, "გბ"],
  ["<kaio@codelitt.com", null, "K"],
  ["@kaio", null, "K"],
  [null, "henry.3rd@x.com", "H"],
  ["Naomasa Ii", null, "NI"],
  ["Rahim Md", null, "RM"],
  ["Rev. Martin Luther King Jr.", null, "MK"],
  ["Miss Jane Doe", null, "JD"],
  ["Kaio Magalhaes <kaio@codelitt.com", null, "KM"],
  ["Kaio Magalhaes kaio@codelitt.com", null, "KM"],
  ["क्षत्रिय", null, "क"],
  ["Henry ３rd", null, "H"],
  ["Henry ٣rd", null, "H"],
  ["Dra. Ana Souza", null, "AS"],
  ["Sr. João Silva", null, "JS"],
  ["Smith, John", "john.smith@x.com", "JS"],
  ["Martin Luther King III", null, "MK"],
  ["Jane Doe, PhD", null, "JD"],
  ["Jr", null, "J"],
  ["Kaio <kaio@codelitt.com>", null, "K"],
  ["<kaio.magalhaes@codelitt.com>", null, "KM"],
  ["Kaio Magalhaes", null, "KM"],
  ["Cher", null, "C"],
  ["  Ana   Souza ", null, "AS"],
  ["Ana\tSouza\n", null, "AS"],
  ["Ana Souza", null, "AS"],
  ["Robert (Bob) Smith", null, "RS"],
  ["Mary-Jane Watson", null, "MW"],
  ["O'Neil", null, "O"],
  ["Ana 🎉", null, "A"],
  ["John Smith 2", null, "JS"],
  ["élise", null, "É"],
  ["élise", null, "É"],
  ["Иван Петров", null, "ИП"],
  ["山田太郎", null, "山"],
  ["Ana 山田", null, "A山"],
  ["𝒳ylophone", null, "𝒳"],
  ["ʻIolani Palace", null, "IP"],
  ["ilker", null, "I"],
  ["ßtefan", null, "ß"],
  ["ﬁona", null, "ﬁ"],
  [null, "kaio.magalhaes@codelitt.com", "KM"],
  [null, "kaio@codelitt.com", "K"],
  [null, "j_doe+test@x.com", "JD"],
  ["", "kaio@codelitt.com", "K"],
  ["   ", "kaio@codelitt.com", "K"],
  ["🎉 123", "kaio@codelitt.com", "K"],
  ["kaio@codelitt.com", null, "K"],
  ["kaio.magalhaes@codelitt.com", "other@x.com", "KM"],
  ["Kaio Magalhaes", "zzz@x.com", "KM"],
  [null, "+tag@x.com", ""],
  [null, "123@x.com", ""],
  [null, null, ""],
  [undefined, undefined, ""],
];

describe("deriveAvatarInitials", () => {
  it.each(rows)("(%j, %j) gives %j", (name, email, initials) => {
    expect(deriveAvatarInitials(name, email)).toBe(initials);
  });

  it("never returns half of a surrogate pair", () => {
    const out = deriveAvatarInitials("𝒳ylophone");
    expect(out).toHaveLength(2);
    expect(out).not.toBe("\uD835");
  });

  it("never reads the email's domain", () => {
    expect(deriveAvatarInitials(null, "kaio@codelitt.com")).not.toContain("C");
  });

  it("reads a whole address as the local part when it has no @", () => {
    expect(deriveAvatarInitials(null, "kaio.magalhaes")).toBe("KM");
  });
});
