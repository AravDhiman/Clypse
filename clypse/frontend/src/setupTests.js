import '@testing-library/jest-dom';

// jsdom does not implement scrollTo or IntersectionObserver by default.
window.scrollTo = jest.fn();

if (!global.IntersectionObserver) {
  global.IntersectionObserver = class IntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
