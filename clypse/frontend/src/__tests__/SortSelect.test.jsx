import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SortSelect from '../components/SortSelect.jsx';

const options = [
  { value: 'popularity', label: 'Most Popular' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'newest', label: 'Newest' },
  { value: 'title', label: 'A–Z' }
];

test('supports arrow, Home/End, Enter, and Escape keyboard navigation', async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  render(<SortSelect value="popularity" options={options} onChange={onChange} />);
  const trigger = screen.getByRole('button', { name: 'Sort movies: Most Popular' });

  trigger.focus();
  await user.keyboard('{ArrowDown}');
  expect(screen.getByRole('option', { name: 'Top Rated' })).toHaveFocus();

  await user.keyboard('{End}');
  expect(screen.getByRole('option', { name: 'A–Z' })).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(onChange).toHaveBeenCalledWith('title');
  expect(trigger).toHaveFocus();

  await user.keyboard('{Enter}');
  expect(screen.getByRole('listbox', { name: 'Sort movies options' })).toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(trigger).toHaveFocus();
  expect(screen.queryByRole('listbox', { name: 'Sort movies options' })).not.toBeInTheDocument();
});
