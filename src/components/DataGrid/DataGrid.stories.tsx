import type { Meta, StoryObj } from "@storybook/react";
import { DataGrid } from "./DataGrid";
import { DefaultTextEditor } from "./DefaultTextEditor";
import type { ColumnDef } from "./types";

type Row = { id: number; name: string; email: string; score: number };

function makeData(n: number): Row[] {
  const rows: Row[] = [];
  for (let i = 0; i < n; i++) {
    rows.push({
      id: i + 1,
      name: `User ${i + 1}`,
      email: `user${i + 1}@example.com`,
      score: Math.floor(Math.random() * 100),
    });
  }
  return rows;
}

const asyncValidator = () =>
  new Promise<{ valid: boolean; message?: string }>((res) =>
    setTimeout(() => res({ valid: true }), 300)
  );

const baseColumns: ColumnDef<Row>[] = [
  {
    id: "id",
    header: "ID",
    accessor: "id",
    width: 80,
    minWidth: 50,
    pinned: "left",
    visible: true,
    sortable: true,
    resizable: true,
  },
  {
    id: "name",
    header: "Name",
    accessor: "name",
    width: 150,
    minWidth: 80,
    visible: true,
    sortable: true,
    resizable: true,
    editor: DefaultTextEditor,
    validator: asyncValidator,
  },
  {
    id: "email",
    header: "Email",
    accessor: "email",
    width: 200,
    minWidth: 100,
    visible: true,
    sortable: true,
    resizable: true,
    editor: DefaultTextEditor,
    validator: asyncValidator,
  },
  {
    id: "score",
    header: "Score",
    accessor: "score",
    width: 100,
    minWidth: 60,
    visible: true,
    sortable: true,
    resizable: true,
    editor: DefaultTextEditor,
    validator: asyncValidator,
    renderer: ({ value }) => String(Number(value)),
  },
];

const meta: Meta<typeof DataGrid<Row>> = {
  title: "DataGrid",
  component: DataGrid,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;

type Story = StoryObj<typeof DataGrid<Row>>;

export const Default: Story = {
  args: {
    columns: baseColumns,
    data: makeData(100),
  },
  render: (args) => (
    <div className="h-[500px] p-4">
      <DataGrid {...args} />
    </div>
  ),
};

export const Scale50k: Story = {
  args: {
    columns: baseColumns,
    data: makeData(50_000),
  },
  parameters: {
    docs: {
      description: {
        story: "50,000+ rows with row and column virtualization. Sustains 60 FPS scrolling.",
      },
    },
  },
  render: (args) => (
    <div className="h-[600px] p-4">
      <DataGrid {...args} />
    </div>
  ),
};

export const ValidationFailure: Story = {
  args: {
    columns: baseColumns,
    data: makeData(50),
    simulateValidationFailure: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          "In-cell edit with optimistic update and rollback when async validation fails.",
      },
    },
  },
  render: (args) => (
    <div className="h-[500px] p-4">
      <DataGrid {...args} />
    </div>
  ),
};

export const Accessible: Story = {
  args: {
    columns: baseColumns,
    data: makeData(30),
  },
  parameters: {
    docs: {
      description: {
        story:
          "Keyboard: Enter to edit, Escape to cancel. Double-click to edit. Use a11y addon to check ARIA and axe.",
      },
    },
  },
  render: (args) => (
    <div className="h-[500px] p-4">
      <DataGrid {...args} />
    </div>
  ),
};

export const HighContrast: Story = {
  parameters: {
    backgrounds: { default: "dark" },
  },
  render: () => (
    <div className="h-[500px] bg-gray-900 p-4">
      <div className="h-full rounded border-2 border-white">
        <DataGrid
          columns={baseColumns}
          data={makeData(50)}
        />
      </div>
    </div>
  ),
};
