import { act, renderHook } from '@testing-library/react';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';

describe('useDebouncedValue', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('delays updating the returned value until inactivity window elapses', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebouncedValue(value, delay),
      { initialProps: { value: 'inc', delay: 400 } }
    );

    expect(result.current).toBe('inc');

    rerender({ value: 'incep', delay: 400 });
    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(result.current).toBe('inc');

    rerender({ value: 'inception', delay: 400 });
    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(result.current).toBe('inc');

    act(() => {
      jest.advanceTimersByTime(150);
    });
    expect(result.current).toBe('inception');
  });
});
