import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Tabs from '../components/Tabs.jsx';

const sampleTabs = [
  { id: 'overview', label: 'Overview', content: <p>Synopsis panel</p> },
  { id: 'reviews', label: 'Reviews', content: <p>Reviews panel</p> },
  { id: 'insights', label: 'Insights', content: <p>Insights panel</p> }
];

describe('Tabs', () => {
  test('renders initial active tab and hides inactive panels', () => {
    render(<Tabs tabs={sampleTabs} label="Movie sections" />);

    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Reviews' })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByText('Synopsis panel')).toBeVisible();
    expect(screen.getByText('Reviews panel')).not.toBeVisible();
  });

  test('switches tabs on click and arrow key navigation', async () => {
    const user = userEvent.setup();
    render(<Tabs tabs={sampleTabs} />);

    await user.click(screen.getByRole('tab', { name: 'Reviews' }));
    expect(screen.getByText('Reviews panel')).toBeVisible();
    expect(screen.getByText('Synopsis panel')).not.toBeVisible();

    const tablist = screen.getByRole('tablist');
    tablist.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Insights' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Insights panel')).toBeVisible();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
  });
});
