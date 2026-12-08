import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ACTORS, createMockApi } from "../../api";
import { AppealForm } from "./AppealForm";

function setup(initialMatchedLeadId?: string) {
  const api = createMockApi({ latency: 0 });
  const onCreated = vi.fn();
  const onCancel = vi.fn();
  render(
    <AppealForm
      api={api}
      actor={ACTORS.advisor}
      initialMatchedLeadId={initialMatchedLeadId}
      onCreated={onCreated}
      onCancel={onCancel}
    />,
  );
  return { api, onCreated };
}

describe("发起申诉表单", () => {
  it("带 matched_lead_id 进入时自动带出被撞企业与对方报备时间", async () => {
    setup("L-4101");
    expect(await screen.findByTestId("matched-company")).toHaveTextContent("云栖数据服务");
    expect(screen.getByTestId("matched-registered-at")).toHaveTextContent("2026-11-13 14:05");
    expect(screen.getByTestId("matched-preview")).toHaveTextContent("招商一组");
  });

  it("证据说明不足 20 字时无法提交", async () => {
    const { api } = setup("L-4101");
    const create = vi.spyOn(api, "createAppeal");
    const evidence = await screen.findByRole("textbox");
    await userEvent.type(evidence, "本人先接触客户");
    await userEvent.click(screen.getByTestId("btn-submit-appeal"));
    expect(create).not.toHaveBeenCalled();
    expect(await screen.findByTestId("form-error")).toHaveTextContent("不少于 20 字");
  });

  it("证据说明满 20 字后提交成功并回调", async () => {
    // L-4105 与本人线索之间没有待裁决申诉，避免命中 409 去重规则。
    const { api, onCreated } = setup("L-4105");
    const create = vi.spyOn(api, "createAppeal");
    const evidence = await screen.findByRole("textbox");
    const text = "本人 11 月 12 日首次电话接触客户并留存沟通纪要，对方 11 月 13 日才报备，请核对记录。";
    await userEvent.type(evidence, text);
    expect(screen.getByTestId("evidence-count")).toHaveTextContent(`${Array.from(text).length} 字`);
    await userEvent.click(screen.getByTestId("btn-submit-appeal"));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0]).toMatchObject({
      myLeadId: "L-3001",
      matchedLeadId: "L-4105",
    });
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(0));
  });
});

