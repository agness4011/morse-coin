import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Field } from "@/components/ui";

const meta = {
  title: "Design system/Field",
  component: Field,
  decorators: [Story => <div className="account-box" style={{ maxWidth: 360 }}><Story /></div>],
  args: {
    label: "아이디",
    children: <input name="username" placeholder="영문, 숫자, 밑줄 3~20자" />,
  },
} satisfies Meta<typeof Field>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Account: Story = {};
