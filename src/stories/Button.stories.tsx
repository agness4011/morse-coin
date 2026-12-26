import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/ui";

const meta = {
  title: "Design system/Button",
  component: Button,
  args: { children: "계속하기" },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Primary: Story = { args: { variant: "primary" } };
export const Metal: Story = { args: { variant: "metal", children: "로그인" } };
export const Wide: Story = { args: { variant: "primary", size: "wide", children: "랜덤 10문제 시작" } };
export const Disabled: Story = { args: { disabled: true } };
