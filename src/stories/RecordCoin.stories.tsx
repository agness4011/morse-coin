import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RecordCoin } from "@/app/RecordCoin";

const meta = {
  title: "Learning/Record coin",
  component: RecordCoin,
  decorators: [Story => <div className="account-box" style={{maxWidth:360}}><Story/></div>],
  args: { learned: "", downloadable: true },
} satisfies Meta<typeof RecordCoin>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const InProgress: Story = { args: { learned: "KMURESNAPT" } };
export const Complete: Story = { args: { learned: "ABCDEFGHIJKLMNOPQRSTUVWXYZ" } };
