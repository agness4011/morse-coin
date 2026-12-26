import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button, Panel, Row } from "@/components/ui";

function PanelDemo() {
  return (
    <Panel>
      <h1>입력 연습</h1>
      <Row className="radio-row"><span>1 / 10 문제</span><span>정답 0</span></Row>
      <Button variant="primary" size="wide">랜덤 10문제 시작</Button>
    </Panel>
  );
}

const meta = {
  title: "Design system/Panel",
  component: PanelDemo,
} satisfies Meta<typeof PanelDemo>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Radio: Story = {};
