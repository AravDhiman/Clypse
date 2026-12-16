import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RatingSelect from '../components/forms/RatingSelect.jsx';

function renderRatingSelect(value = '') {
  const props = {
    id: 'rating',
    labelId: 'rating-label',
    value,
    invalid: false,
    onChange: jest.fn(),
    onBlur: jest.fn()
  };
  const view = render(
    <div>
      <label id="rating-label" htmlFor="rating">Your rating (1–10)</label>
      <RatingSelect {...props} />
    </div>
  );
  return { ...view, props };
}

test('uses a custom listbox and selects a rating without a native select element', async () => {
  const user = userEvent.setup();
  const { container, props } = renderRatingSelect();
  const trigger = screen.getByRole('button', { name: 'Your rating (1–10)' });

  expect(container.querySelector('select')).not.toBeInTheDocument();
  await user.click(trigger);
  expect(screen.getByRole('listbox', { name: 'Your rating (1–10)' })).toBeInTheDocument();
  expect(screen.getAllByRole('option')).toHaveLength(10);
  await user.click(screen.getByRole('option', { name: '8 / 10' }));

  expect(props.onChange).toHaveBeenCalledWith('8');
  expect(props.onBlur).toHaveBeenCalled();
  expect(trigger).toHaveFocus();
  expect(screen.queryByRole('listbox', { name: 'Your rating (1–10)' })).not.toBeInTheDocument();
});

test('supports arrow-key selection, Escape, and focus restoration', async () => {
  const user = userEvent.setup();
  renderRatingSelect();
  const trigger = screen.getByRole('button', { name: 'Your rating (1–10)' });

  trigger.focus();
  await user.keyboard('{ArrowDown}');
  expect(screen.getByRole('option', { name: '10 / 10' })).toHaveFocus();
  await user.keyboard('{ArrowDown}');
  expect(screen.getByRole('option', { name: '9 / 10' })).toHaveFocus();
  await user.keyboard('{Escape}');

  expect(trigger).toHaveFocus();
  expect(screen.queryByRole('listbox', { name: 'Your rating (1–10)' })).not.toBeInTheDocument();
});
