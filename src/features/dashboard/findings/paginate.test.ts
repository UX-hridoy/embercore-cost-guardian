import { paginate } from "./paginate";

const rows = Array.from({ length: 17 }, (_, index) => index);

describe("paginate", () => {
  it("cuts out a page and counts what it shows", () => {
    expect(paginate(rows, 1, 10)).toMatchObject({
      page: 1,
      pageCount: 2,
      count: "10 of 17 findings",
    });
    expect(paginate(rows, 2, 10).rows).toEqual([10, 11, 12, 13, 14, 15, 16]);
  });

  it("keeps the page inside the list", () => {
    expect(paginate(rows, 9, 10).page).toBe(2);
    expect(paginate([], 1, 10)).toMatchObject({ page: 1, pageCount: 1, count: "0 of 0 findings" });
    expect(paginate([1], 1, 10).count).toBe("1 of 1 finding");
  });
});

describe("paginate, many findings", () => {
  it("writes large counts with thousands separators", () => {
    const many = Array.from({ length: 1217 }, (_, index) => index);
    expect(paginate(many, 1, 10)).toMatchObject({ pageCount: 122, count: "10 of 1,217 findings" });
  });
});
