import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import useInterval from '@/utils/interval';
import useWindowSize from '@/utils/resize';
import useTimeout from '@/utils/timeout';

beforeEach(() => {
    vi.useFakeTimers();
});
afterEach(() => {
    vi.useRealTimers();
});

it('useInterval keeps calling the newest callback, and stops when the component goes', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender, unmount } = renderHook(({ callback }) => useInterval(callback, 100), { initialProps: { callback: first } });
    vi.advanceTimersByTime(200);
    rerender({ callback: second });
    vi.advanceTimersByTime(300);
    unmount();
    vi.advanceTimersByTime(500);
    expect(first).toHaveBeenCalledTimes(2);
    expect(second).toHaveBeenCalledTimes(3);
});

it('useTimeout calls once, and not at all when the component goes first', () => {
    const called = vi.fn();
    renderHook(() => useTimeout(called, 100));
    vi.advanceTimersByTime(1000);
    expect(called).toHaveBeenCalledTimes(1);

    const never = vi.fn();
    renderHook(() => useTimeout(never, 100)).unmount();
    vi.advanceTimersByTime(1000);
    expect(never).not.toHaveBeenCalled();
});

it('useWindowSize follows the window', () => {
    const { result } = renderHook(() => useWindowSize());
    act(() => {
        vi.stubGlobal('innerWidth', 500);
        vi.stubGlobal('innerHeight', 300);
        window.dispatchEvent(new Event('resize'));
    });
    expect(result.current).toEqual({ width: 500, height: 300 });
});
