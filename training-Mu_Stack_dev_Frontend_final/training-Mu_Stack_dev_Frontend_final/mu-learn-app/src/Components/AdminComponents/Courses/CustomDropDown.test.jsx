/* eslint-disable no-undef */
/* eslint-disable react/prop-types */
/* eslint-disable react/react-in-jsx-scope */
import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import CustomDropdown from './CustomDropDown';

describe('CustomDropdown Component', () => {
  const defaultProps = {
    options: [
      { value: '1', label: 'Option 1' },
      { value: '2', label: 'Option 2' },
      { value: '3', label: 'Option 3' },
    ],
    value: '',
    onChange: vi.fn(),
    placeholder: 'Select an option',
    className: '',
    error: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders with default props and placeholder', () => {
    render(<CustomDropdown {...defaultProps} />);

    const button = screen.getByRole('button', { name: /select an option/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('bg-gray-700 text-white');
    expect(screen.queryByTestId('error-message')).not.toBeInTheDocument();
    expect(screen.queryByTestId('dropdown')).not.toBeInTheDocument();
  });

  test('renders with selected value', () => {
    render(<CustomDropdown {...defaultProps} value="2" />);

    const button = screen.getByRole('button', { name: /option 2/i });
    expect(button).toBeInTheDocument();
    expect(button.querySelector('span')).toHaveClass('text-white');
  });

  test('renders with error message', () => {
    render(<CustomDropdown {...defaultProps} error="Required field" />);

    const error = screen.getByTestId('error-message');
    expect(error).toBeInTheDocument();
    expect(error).toHaveTextContent('Required field');
    expect(screen.getByRole('button')).toHaveClass('border-red-500');
  });

  test('renders with custom className and placeholder', () => {
    render(
      <CustomDropdown
        {...defaultProps}
        className="custom-class"
        placeholder="Choose something"
      />
    );

    const container = screen.getByRole('button').parentElement;
    expect(container).toHaveClass('custom-class');
    expect(screen.getByRole('button', { name: /choose something/i })).toBeInTheDocument();
  });

  test('toggles dropdown on button click', async () => {
    render(<CustomDropdown {...defaultProps} />);

    const button = screen.getByRole('button', { name: /select an option/i });
    await userEvent.click(button);

    const dropdown = screen.getByTestId('dropdown');
    expect(dropdown).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /option/i })).toHaveLength(3);

    await userEvent.click(button);
    await waitFor(() => {
      expect(screen.queryByTestId('dropdown')).not.toBeInTheDocument();
    });
  });

  test('closes dropdown when clicking outside', async () => {
    render(<CustomDropdown {...defaultProps} />);

    await userEvent.click(screen.getByRole('button', { name: /select an option/i }));
    expect(screen.getByTestId('dropdown')).toBeInTheDocument();

    await userEvent.click(document.body);
    await waitFor(() => {
      expect(screen.queryByTestId('dropdown')).not.toBeInTheDocument();
    });
  });

  test('filters options based on search term', async () => {
    render(<CustomDropdown {...defaultProps} />);

    await userEvent.click(screen.getByRole('button', { name: /select an option/i }));
    const searchInput = screen.getByPlaceholderText('Search...');
    await userEvent.type(searchInput, 'Option 2');

    expect(screen.getByRole('button', { name: /option 2/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /option 1/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /option 3/i })).not.toBeInTheDocument();
  });

  test('displays "No options found" when no matches', async () => {
    render(<CustomDropdown {...defaultProps} />);

    await userEvent.click(screen.getByRole('button', { name: /select an option/i }));
    await userEvent.type(screen.getByPlaceholderText('Search...'), 'Nonexistent');

    expect(screen.getByText('No options found')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /option/i })).not.toBeInTheDocument();
  });

  test('selects an option and calls onChange', async () => {
    render(<CustomDropdown {...defaultProps} />);

    await userEvent.click(screen.getByRole('button', { name: /select an option/i }));
    await userEvent.click(screen.getByRole('button', { name: /option 2/i }));

    expect(defaultProps.onChange).toHaveBeenCalledWith({ target: { value: '2' } });
    expect(screen.queryByTestId('dropdown')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /option 2/i })).toBeInTheDocument();
  });

  test('handles empty options array', () => {
    render(<CustomDropdown {...defaultProps} options={[]} />);

    const button = screen.getByRole('button', { name: /select an option/i });
    expect(button).toBeInTheDocument();

    userEvent.click(button);
    expect(screen.getByText('No options found')).toBeInTheDocument();
  });

  test('does not close dropdown when clicking search input', async () => {
    render(<CustomDropdown {...defaultProps} />);

    await userEvent.click(screen.getByRole('button', { name: /select an option/i }));
    const searchInput = screen.getByPlaceholderText('Search...');
    await userEvent.click(searchInput);

    expect(screen.getByTestId('dropdown')).toBeInTheDocument();
  });

  test('rotates arrow icon when dropdown is open', async () => {
    render(<CustomDropdown {...defaultProps} />);

    const button = screen.getByRole('button', { name: /select an option/i });
    const arrow = button.querySelector('svg');
    expect(arrow).not.toHaveClass('rotate-180');

    await userEvent.click(button);
    expect(arrow).toHaveClass('rotate-180');
  });
});

// Add data-testid attributes to CustomDropdown.jsx for testing
// Modify the component to include these attributes:
// eslint-disable-next-line no-unused-vars
const CustomDropdownWithTestIds = (props) => (
  <CustomDropdown
    {...props}
    ref={(el) => (props.ref ? props.ref(el) : null)}
    data-testid="dropdown-container"
  >
    <div data-testid="dropdown" className="absolute z-10 w-full mt-1 bg-gray-700 rounded-lg shadow-lg max-h-60 overflow-auto">
      {/* ... rest of the dropdown content ... */}
    </div>
    {props.error && <p data-testid="error-message" className="text-red-500 text-sm mt-1">{props.error}</p>}
  </CustomDropdown>
);