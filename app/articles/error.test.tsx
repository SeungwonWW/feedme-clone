import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import ArticlesError from "./error";

test("목록을 불러오지 못하면 오류를 보이고 다시 시도하면 retry를 부른다", () => {
  const retry = vi.fn();
  render(<ArticlesError error={new Error("boom")} retry={retry} />);
  expect(screen.getByRole("alert")).toHaveTextContent("불러오지 못했습니다");
  fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
  expect(retry).toHaveBeenCalledTimes(1);
});
