import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { AppealRecord } from "../../types";
import { ACTORS, createMockApi } from "../../api";
import { seedAppeals } from "../../api/mock/seed";
import { DecisionDrawer } from "./DecisionDrawer";

const appeals = seedAppeals();
const findAppeal = (id: string): AppealRecord => {
  const found = appeals.find((item) => item.id === id);
  if (!found) throw new Error(`missing seed ${id}`);
  return found;
};

function setup(id: string, role: "advisor" | "supervisor" | "owner" = "supervisor") {
  const api = createMockApi({ latency: 0 });
  const onDecided = vi.fn();
  const onClose = vi.fn();
  render(
    <DecisionDrawer
      appeal={findAppeal(id)}
      actor={ACTORS[role]}
      api={api}
      onClose={onClose}
      onDecided={onDecided}
    />,
  );
  return { api, onDecided, onClose };
}

describe("裁决抽屉 · 报备时间高亮（AC1）", () => {
  it("申诉方报备更早时高亮申诉方并标记先报备", async () => {
    setup("AP-2401");
    const mine = await screen.findByTestId("party-card-my");
    const other = screen.getByTestId("party-card-other");
    expect(mine).toHaveAttribute("data-earlier", "true");
    expect(mine).toHaveClass("appeal-party--earlier");
    expect(other).toHaveAttribute("data-earlier", "false");
    expect(screen.getByTestId("earlier-badge-my")).toHaveTextContent("先报备");
    expect(screen.queryByTestId("earlier-badge-other")).toBeNull();
    expect(screen.getByTestId("report-time-my")).toHaveTextContent("2026-11-12 09:20");
    expect(screen.getByTestId("report-time-other")).toHaveTextContent("2026-11-13 14:05");
  });

  it("被撞方报备更早时高亮被撞方", async () => {
    setup("AP-2402");
    const mine = await screen.findByTestId("party-card-my");
    const other = screen.getByTestId("party-card-other");
    expect(mine).toHaveAttribute("data-earlier", "false");
    expect(other).toHaveAttribute("data-earlier", "true");
    expect(screen.getByTestId("earlier-badge-other")).toHaveTextContent("先报备");
    expect(screen.queryByTestId("earlier-badge-my")).toBeNull();
  });
});

describe("裁决抽屉 · 维持原归属需意见（AC2）", () => {
  it("不填意见点维持原归属时无法提交并提示", async () => {
    const { api } = setup("AP-2401");
    const decide = vi.spyOn(api, "decideAppeal");
    const keep = await screen.findByTestId("btn-keep");
    await userEvent.click(keep);
    expect(decide).not.toHaveBeenCalled();
    expect(await screen.findByTestId("opinion-error")).toHaveTextContent("裁决意见不少于 10 字，当前 0 字");
    expect(screen.getByTestId("decision-drawer")).toBeInTheDocument();
  });

  it("意见只有 9 字时仍被拒绝", async () => {
    const { api } = setup("AP-2401");
    const decide = vi.spyOn(api, "decideAppeal");
    const input = await screen.findByRole("textbox");
    await userEvent.type(input, "甲".repeat(9));
    await userEvent.click(screen.getByTestId("btn-keep"));
    expect(decide).not.toHaveBeenCalled();
    expect(await screen.findByTestId("opinion-error")).toHaveTextContent("当前 9 字");
  });

  it("填写 10 字以上意见后维持原归属可以提交", async () => {
    const { api, onDecided } = setup("AP-2401");
    const decide = vi.spyOn(api, "decideAppeal");
    const input = await screen.findByRole("textbox");
    await userEvent.type(input, "对方报备时间更晚且未实际拜访，维持原有归属。");
    await userEvent.click(screen.getByTestId("btn-keep"));
    await waitFor(() => expect(decide).toHaveBeenCalledTimes(1));
    expect(decide.mock.calls[0][0]).toMatchObject({ appealId: "AP-2401", verdict: "kept" });
    await waitFor(() => expect(onDecided).toHaveBeenCalled());
    expect(onDecided.mock.calls[0][0].status).toBe("kept");
  });

  it("判给申诉人同样需要 10 字意见，不足时无法提交", async () => {
    const { api, onDecided } = setup("AP-2401");
    const decide = vi.spyOn(api, "decideAppeal");
    await userEvent.click(await screen.findByTestId("btn-grant"));
    expect(decide).not.toHaveBeenCalled();
    expect(await screen.findByTestId("opinion-error")).toHaveTextContent("裁决意见不少于 10 字，当前 0 字");
    await userEvent.type(screen.getByRole("textbox"), "申诉人报备在先且材料一致，判给申诉人。");
    await userEvent.click(screen.getByTestId("btn-grant"));
    await waitFor(() => expect(decide).toHaveBeenCalledTimes(1));
    expect(decide.mock.calls[0][0]).toMatchObject({ appealId: "AP-2401", verdict: "granted" });
    await waitFor(() => expect(onDecided).toHaveBeenCalled());
    expect(onDecided.mock.calls[0][0].status).toBe("granted");
  });
});

describe("裁决抽屉 · 跨团队只读（AC3）", () => {
  it("主管打开跨团队申诉时按钮禁用并提示需会所负责人裁决", async () => {
    const { api } = setup("AP-2402", "supervisor");
    const decide = vi.spyOn(api, "decideAppeal");
    expect(await screen.findByTestId("cross-team-readonly")).toHaveTextContent("需会所负责人裁决");
    expect(screen.getByTestId("btn-keep")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByTestId("btn-grant")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByTestId("btn-keep")).toHaveClass("t-is-disabled");
    expect(screen.getByRole("textbox")).toBeDisabled();
    await userEvent.click(screen.getByTestId("btn-grant"));
    expect(decide).not.toHaveBeenCalled();
    expect(screen.queryByTestId("opinion-error")).toBeNull();
  });

  it("会所负责人对同一跨团队申诉可裁决", async () => {
    setup("AP-2402", "owner");
    expect(await screen.findByTestId("party-card-my")).toBeInTheDocument();
    expect(screen.queryByTestId("cross-team-readonly")).toBeNull();
    expect(screen.getByTestId("btn-keep")).not.toHaveAttribute("aria-disabled", "true");
    expect(screen.getByTestId("btn-grant")).not.toHaveAttribute("aria-disabled", "true");
  });

  it("同团队申诉在主管视角不出现只读提示", async () => {
    setup("AP-2401", "supervisor");
    expect(await screen.findByTestId("party-card-my")).toBeInTheDocument();
    expect(screen.queryByTestId("cross-team-readonly")).toBeNull();
    expect(screen.getByTestId("btn-keep")).not.toHaveAttribute("aria-disabled", "true");
  });
});

describe("裁决抽屉 · 疑似重复抽查", () => {
  it("抽查展示确认不同企业与合并线索两个操作", async () => {
    const { api, onDecided } = setup("AP-2501", "owner");
    const decide = vi.spyOn(api, "decideAppeal");
    expect(await screen.findByTestId("btn-different-company")).toHaveTextContent("确认不同企业");
    expect(screen.getByTestId("btn-merge-lead")).toHaveTextContent("合并为同一线索");
    expect(screen.queryByTestId("btn-keep")).toBeNull();
    await userEvent.click(screen.getByTestId("btn-merge-lead"));
    await waitFor(() => expect(decide).toHaveBeenCalledTimes(1));
    expect(decide.mock.calls[0][0]).toMatchObject({ verdict: "merged" });
    await waitFor(() => expect(onDecided).toHaveBeenCalled());
  });
});
