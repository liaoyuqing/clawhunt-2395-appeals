import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import { createMockApi } from "../api";

describe("工作台外壳", () => {
  it("顾问视角默认渲染我发起的列表", async () => {
    render(<App api={createMockApi({ latency: 0 })} initialRole="advisor" />);
    expect(await screen.findByTestId("advisor-view")).toBeInTheDocument();
    expect(screen.getByText("/sales/appeals")).toBeInTheDocument();
  });

  it("切换主管视角后进入待裁决并保留两个 Tab", async () => {
    render(<App api={createMockApi({ latency: 0 })} initialRole="advisor" />);
    await screen.findByTestId("advisor-view");
    await userEvent.click(screen.getByText("主管视角"));
    expect(await screen.findByTestId("supervisor-view")).toBeInTheDocument();
    expect(screen.getByText(/撞单申诉（2）/)).toBeInTheDocument();
    expect(screen.getByText(/疑似重复抽查（2）/)).toBeInTheDocument();
  });

  it("主管视角可直接打开跨团队申诉的裁决抽屉", async () => {
    render(
      <App api={createMockApi({ latency: 0 })} initialRole="supervisor" initialOpenId="AP-2402" />,
    );
    expect(await screen.findByTestId("decision-drawer")).toBeInTheDocument();
    expect(await screen.findByTestId("cross-team-readonly")).toHaveTextContent("需会所负责人裁决");
  });
});

