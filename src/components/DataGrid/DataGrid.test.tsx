import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { DataGrid } from './DataGrid';
import { DefaultTextEditor } from './DefaultTextEditor';
import type { ColumnDef } from './types';

type TestRow = {
  id: number;
  name: string;
  score: number;
};

const columns: ColumnDef<TestRow>[] = [
  {
    id: 'id',
    header: 'ID',
    accessor: 'id',
    width: 50,
    minWidth: 50,
    visible: true,
    sortable: true,
    resizable: true,
  },
  {
    id: 'name',
    header: 'Name',
    accessor: 'name',
    width: 100,
    minWidth: 100,
    visible: true,
    sortable: true,
    resizable: true,
    editor: DefaultTextEditor,
  },
  {
    id: 'score',
    header: 'Score',
    accessor: 'score',
    width: 80,
    minWidth: 80,
    visible: true,
    sortable: true,
    resizable: true,
  },
];

const data: TestRow[] = [
  { id: 1, name: 'Alice', score: 10 },
  { id: 2, name: 'Bob', score: 20 },
  { id: 3, name: 'Charlie', score: 30 },
];

describe('DataGrid', () => {
  it('renders grid with headers and rows', () => {
    render(<DataGrid columns={columns} data={data} />);
    
    // Check headers
    expect(screen.getByRole('columnheader', { name: 'ID' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Score' })).toBeInTheDocument();

    // Check rows (virtualization might limit rendering, but with 3 rows and default height, all should be visible)
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('Charlie')).toBeInTheDocument();
  });

  it('sorts data when header is clicked', async () => {
    const user = userEvent.setup();
    render(<DataGrid columns={columns} data={data} />);

    const nameHeader = screen.getByRole('columnheader', { name: 'Name' });
    const headerButton = within(nameHeader).getByRole('button'); // Assuming header content is clickable or has a button

    // Initial order: Alice, Bob, Charlie
    const rowsBefore = screen.getAllByRole('row').slice(1); // skip header row
    expect(rowsBefore[0]).toHaveTextContent('Alice');

    // Click to sort Descending (or Ascending if initial is none)
    // The implementation toggles: None -> Asc -> Desc -> None (or similar)
    // Let's check the implementation: 
    // toggleSort: if found (asc) -> desc; else -> asc.
    
    await user.click(headerButton); // Ascending
    
    // Should be Alice, Bob, Charlie (already sorted alphabetically)
    // Let's reverse sort
    await user.click(headerButton); // Descending

    const rowsAfter = screen.getAllByRole('row').slice(1);
    expect(rowsAfter[0]).toHaveTextContent('Charlie');
    expect(rowsAfter[1]).toHaveTextContent('Bob');
    expect(rowsAfter[2]).toHaveTextContent('Alice');
  });

  it('enters edit mode on double click and saves value', async () => {
    const user = userEvent.setup();
    const onDataChange = vi.fn();
    render(<DataGrid columns={columns} data={data} onDataChange={onDataChange} />);

    const cell = screen.getByText('Alice');
    await user.dblClick(cell);

    const input = screen.getByDisplayValue('Alice');
    expect(input).toBeInTheDocument();
    expect(input).toHaveFocus();

    await user.keyboard('Alice Updated{Enter}');

    expect(onDataChange).toHaveBeenCalledTimes(1);
    const firstCallArgs = onDataChange.mock.calls[0];
    expect(firstCallArgs).toBeDefined(); // Ensure the call happened
    const newData = firstCallArgs[0];
    expect(newData[0].name).toBe('Alice Updated');
  });

  it('cancels edit on Escape', async () => {
    const user = userEvent.setup();
    const onDataChange = vi.fn();
    render(<DataGrid columns={columns} data={data} onDataChange={onDataChange} />);

    const cell = screen.getByText('Alice');
    await user.dblClick(cell);

    const input = screen.getByDisplayValue('Alice');
    await user.keyboard('{Escape}');

    expect(input).not.toBeInTheDocument();
    expect(onDataChange).not.toHaveBeenCalled();
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });
});
