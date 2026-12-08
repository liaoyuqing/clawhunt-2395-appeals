import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ACTORS, createMockApi } from "../../api";
import { AdvisorView } from "./AdvisorView";

function setup(initialMatchedLeadId?: string) {
  const api = createMockApi({ latency: 0 });
  render(<AdvisorView api={api} actor={ACTORS.advisor} initialMatchedLeadId={initialMatchedLeadId} />);
  return { api };
}

describe("顾问视角 · 我发起的", () => {
  it("列表展示企业名、发起时间、状态与裁决意见", async () => {
    setup();
    const row = await screen.findByTestId("appeal-row-AP-2403");
    expect(row).toHaveTextContent("蓝湾精工装备");
    expect(row).toHaveTextContent("2026-11-18 11:05");
    expect(screen.getByTestId("status-granted")).toHaveTextContent("已判给申诉人");
    expect(screen.getByTestId("opinion-AP-2403")).toHaveTextContent("核验签到记录与拜访纪要属实");
  });

  it("待裁决记录可撤回，撤回后状态变为已撤回且按钮消失", async () => {
    setup();
    const button = await screen.findByTestId("btn-withdraw-AP-2401");
    await userEvent.click(button);
    await userEvent.click(await screen.findByRole("button", { name: "确认撤回" }));
    await waitFor(() =>
      expect(within(screen.getByTestId("appeal-row-AP-2401")).getByTestId("status-withdrawn")).toBeInTheDocument(),
    );
    expect(screen.queryByTestId("btn-withdraw-AP-2401")).toBeNull();
    expect(screen.getByTestId("appeal-row-AP-2401")).toHaveTextContent("已撤回");
  });

  it("已裁决记录不展示撤回入口", async () => {
    setup();
    await screen.findByTestId("appeal-row-AP-2403");
    expect(screen.queryByTestId("btn-withdraw-AP-2403")).toBeNull();
  });

  it("带 matched_lead_id 进入时直接打开已预填的申诉表单", async () => {
    setup("L-4102");
    expect(await screen.findByTestId("appeal-form")).toBeInTheDocument();
    expect(await screen.findByTestId("matched-company")).toHaveTextContent("蓝湾精工装备");
  });
});

