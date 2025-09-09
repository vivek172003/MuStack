import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import MaterialCard from './MaterialCard';
import '@testing-library/jest-dom';

// Mock the imported assets
vi.mock('../../../assets/AssetsImport', () => ({
  MdModeEdit: () => <div data-testid="edit-icon" />,
  MdDelete: () => <div data-testid="delete-icon" />,
  MdCheckCircle: () => <div data-testid="activate-icon" />,
}));

// Default props for the MaterialCard
const defaultProps = {
  material: {
    materialTitle: 'Test Material',
    materialDescription: 'Test Description',
    courseName: 'Test Course',
    materialPath: 'http://example.com',
    materialDate: '2023-10-01',
    createdByName: 'Test User',
    isActive: true,
  },
  handleEditMaterial: vi.fn(),
  setConfirmActionMaterial: vi.fn(),
};

describe('MaterialCard', () => {
  it('renders without crashing', () => {
    render(<MaterialCard {...defaultProps} />);
    expect(screen.getByText('Test Material', { selector: 'h2' })).toBeInTheDocument();
    expect(screen.getByText('Test Description', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText('Course Name: Test Course')).toBeInTheDocument();
  });

  it('displays material title with tooltip', () => {
    render(<MaterialCard {...defaultProps} />);
    const titleElement = screen.getByText('Test Material', { selector: 'h2' });
    expect(titleElement).toHaveClass('line-clamp-2');
    const tooltip = screen.getByText('Test Material', { selector: 'div.group-hover\\:block' });
    expect(tooltip).toHaveClass('bg-black');
  });

  it('displays material description with tooltip', () => {
    render(<MaterialCard {...defaultProps} />);
    const descElement = screen.getByText('Test Description', { selector: 'p.line-clamp-2' });
    expect(descElement).toHaveClass('line-clamp-2');
    const tooltip = screen.getByText('Test Description', { selector: 'div.group-hover\\:block' });
    expect(tooltip).toHaveClass('bg-black');
  });

  it('renders material link correctly', () => {
    render(<MaterialCard {...defaultProps} />);
    const link = screen.getByText('View Material →');
    expect(link).toHaveAttribute('href', 'http://example.com');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('displays formatted upload date', () => {
    render(<MaterialCard {...defaultProps} />);
    expect(screen.getByText('Uploaded on: 10/1/2023')).toBeInTheDocument();
  });

  it('displays created by name', () => {
    render(<MaterialCard {...defaultProps} />);
    expect(screen.getByText('Created by: Test User')).toBeInTheDocument();
  });

  it('shows edit and delete buttons for active material', () => {
    render(<MaterialCard {...defaultProps} />);
    expect(screen.getByTestId('edit-icon')).toBeInTheDocument();
    expect(screen.getByTestId('delete-icon')).toBeInTheDocument();
  });

  it('calls handleEditMaterial when edit button is clicked', () => {
    render(<MaterialCard {...defaultProps} />);
    fireEvent.click(screen.getByTestId('edit-icon').parentElement);
    expect(defaultProps.handleEditMaterial).toHaveBeenCalledWith(defaultProps.material);
  });

  it('calls setConfirmActionMaterial when delete button is clicked', () => {
    render(<MaterialCard {...defaultProps} />);
    fireEvent.click(screen.getByTestId('delete-icon').parentElement);
    expect(defaultProps.setConfirmActionMaterial).toHaveBeenCalledWith(defaultProps.material);
  });

  it('shows inactive status and activate button for inactive material', () => {
    const inactiveProps = {
      ...defaultProps,
      material: {
        ...defaultProps.material,
        isActive: false,
      },
    };
    render(<MaterialCard {...inactiveProps} />);
    expect(screen.getByText('Inactive')).toBeInTheDocument();
    expect(screen.getByText('Activate')).toBeInTheDocument();
    expect(screen.queryByTestId('edit-icon')).not.toBeInTheDocument();
    expect(screen.queryByTestId('delete-icon')).not.toBeInTheDocument();
  });

  it('calls setConfirmActionMaterial when activate button is clicked', () => {
    const inactiveProps = {
      ...defaultProps,
      material: {
        ...defaultProps.material,
        isActive: false,
      },
    };
    render(<MaterialCard {...inactiveProps} />);
    fireEvent.click(screen.getByText('Activate'));
    expect(defaultProps.setConfirmActionMaterial).toHaveBeenCalledWith(inactiveProps.material);
  });

  it('handles missing materialDate gracefully', () => {
    const props = {
      ...defaultProps,
      material: {
        ...defaultProps.material,
        materialDate: null,
      },
    };
    render(<MaterialCard {...props} />);
    expect(screen.queryByText(/Uploaded on:/)).not.toBeInTheDocument();
  });

  it('handles missing createdByName gracefully', () => {
    const props = {
      ...defaultProps,
      material: {
        ...defaultProps.material,
        createdByName: null,
      },
    };
    render(<MaterialCard {...props} />);
    expect(screen.queryByText(/Created by:/)).not.toBeInTheDocument();
  });

  it('handles missing materialPath gracefully', () => {
    const props = {
      ...defaultProps,
      material: {
        ...defaultProps.material,
        materialPath: null,
      },
    };
    render(<MaterialCard {...props} />);
    const link = screen.getByText('View Material →');
    expect(link).not.toHaveAttribute('href');
  });
});