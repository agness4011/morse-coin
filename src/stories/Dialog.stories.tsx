import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button, Dialog } from "@/components/ui";

function DialogDemo() {
  return (
    <Dialog open className="account-box" barClassName="account-top" title="로그인" closeLabel="닫기">
      <p>회원 계정으로 학습 기록을 이어갑니다.</p>
      <Button variant="metal" className="account-main">로그인</Button>
    </Dialog>
  );
}

const meta = {
  title: "Design system/Dialog",
  component: DialogDemo,
} satisfies Meta<typeof DialogDemo>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Account: Story = {};
