import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ActivityGrid } from "@/app/lesson/Activity";
import "@/app/lesson/lesson.css";

const meta = {
  title: "Learning/Activity",
  component: ActivityGrid,
  decorators: [Story => <div className="course" style={{maxWidth:480}}><Story/></div>],
  args: { today: "2026-06-19", activity: {} },
} satisfies Meta<typeof ActivityGrid>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const FourLevels: Story = {
  args: { activity: {
    "2026-06-12":1, "2026-06-13":10, "2026-06-14":11, "2026-06-15":30,
    "2026-06-16":31, "2026-06-17":50, "2026-06-18":51, "2026-06-19":12,
  } },
};
