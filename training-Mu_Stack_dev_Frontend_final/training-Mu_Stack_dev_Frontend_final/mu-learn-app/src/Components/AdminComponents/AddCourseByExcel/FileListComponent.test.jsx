import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import FileList from './FileListComponent';

// Mock lucide-react components
vi.mock('lucide-react', () => ({
  FileDown: () => <div data-testid="file-down-icon" />,
  CheckCircle: () => <div data-testid="check-circle-icon" />,
  X: () => <div data-testid="x-icon" />,
}));

describe('FileList Component', () => {
  // Mock functions
  const mockRemoveFile = vi.fn();
  const mockProcessFiles = vi.fn();

  // Mock file data
  const mockFiles = [
    { name: 'test-file-1.pdf', size: 1024 * 100 }, // 100 KB
    { name: 'test-file-2.docx', size: 1024 * 250 }, // 250 KB
  ];

  // Helper function to render component with default props
  const renderFileList = (props = {}) => {
    const defaultProps = {
      files: [],
      removeFile: mockRemoveFile,
      processFiles: mockProcessFiles,
      isProcessing: false,
      ...props,
    };
    return render(<FileList {...defaultProps} />);
  };

  beforeEach(() => {
    mockRemoveFile.mockClear();
    mockProcessFiles.mockClear();
  });

  it('renders empty state when no files are provided', () => {
    renderFileList();
    expect(screen.getByText('No files uploaded yet')).toBeInTheDocument();
  });

  it('renders files correctly when files are provided', () => {
    renderFileList({ files: mockFiles });
    expect(screen.getByText('test-file-1.pdf')).toBeInTheDocument();
    expect(screen.getByText('test-file-2.docx')).toBeInTheDocument();
    expect(screen.getByText('100.00 KB')).toBeInTheDocument();
    expect(screen.getByText('250.00 KB')).toBeInTheDocument();
    expect(screen.getAllByTestId('file-down-icon')).toHaveLength(2);
    expect(screen.getAllByTestId('check-circle-icon')).toHaveLength(2);
  });

  it('calls removeFile when remove button is clicked', () => {
    renderFileList({ files: mockFiles });
    const removeButtons = screen.getAllByRole('button', { name: /remove file/i });
    fireEvent.click(removeButtons[0]);
    expect(mockRemoveFile).toHaveBeenCalledWith(0);
    expect(mockRemoveFile).toHaveBeenCalledTimes(1);
  });

  it('calls processFiles when process button is clicked', () => {
    renderFileList({ files: mockFiles });
    const processButton = screen.getByText('Process Uploaded Files');
    fireEvent.click(processButton);
    expect(mockProcessFiles).toHaveBeenCalledTimes(1);
  });

  it('disables process button when no files are uploaded', () => {
    renderFileList();
    const processButton = screen.getByText('Process Uploaded Files');
    expect(processButton).toBeDisabled();
    fireEvent.click(processButton);
    expect(mockProcessFiles).not.toHaveBeenCalled();
  });

  it('disables process button and shows processing text during processing', () => {
    renderFileList({ files: mockFiles, isProcessing: true });
    const processButton = screen.getByText('Processing...');
    expect(processButton).toBeDisabled();
    fireEvent.click(processButton);
    expect(mockProcessFiles).not.toHaveBeenCalled();
  });

  it('changes process button text during processing', () => {
    const { rerender } = renderFileList({ files: mockFiles });
    expect(screen.getByText('Process Uploaded Files')).toBeInTheDocument();
    rerender(
      <FileList
        files={mockFiles}
        removeFile={mockRemoveFile}
        processFiles={mockProcessFiles}
        isProcessing={true}
      />
    );
    expect(screen.getByText('Processing...')).toBeInTheDocument();
  });

  it('applies active button classes when files are present and not processing', () => {
    renderFileList({ files: mockFiles });
    const processButton = screen.getByText('Process Uploaded Files');
    expect(processButton).toHaveClass('bg-blue-600');
    expect(processButton).toHaveClass('hover:bg-blue-700');
    expect(processButton).toHaveClass('text-white');
  });

  it('applies inactive button classes when no files are present', () => {
    renderFileList();
    const processButton = screen.getByText('Process Uploaded Files');
    expect(processButton).toHaveClass('bg-gray-300');
    expect(processButton).toHaveClass('text-gray-500');
    expect(processButton).toHaveClass('cursor-not-allowed');
  });

  it('applies inactive button classes when processing with files', () => {
    renderFileList({ files: mockFiles, isProcessing: true });
    const processButton = screen.getByText('Processing...');
    expect(processButton).toHaveClass('bg-gray-300');
    expect(processButton).toHaveClass('text-gray-500');
    expect(processButton).toHaveClass('cursor-not-allowed');
  });

  it('disables remove button during processing', () => {
    renderFileList({ files: mockFiles, isProcessing: true });
    const removeButtons = screen.getAllByRole('button', { name: /remove file/i });
    expect(removeButtons[0]).toBeDisabled();
    fireEvent.click(removeButtons[0]);
    expect(mockRemoveFile).not.toHaveBeenCalled();
  });

  it('renders long file names with truncation', () => {
    const longFileName = {
      name: 'this-is-a-very-long-file-name-that-should-be-truncated.pdf',
      size: 1024 * 100,
    };
    renderFileList({ files: [longFileName] });
    const fileNameElement = screen.getByText(longFileName.name);
    expect(fileNameElement).toHaveClass('truncate');
    expect(fileNameElement).toHaveClass('max-w-xs');
  });

  it('handles large file sizes correctly', () => {
    const largeFile = { name: 'large-file.pdf', size: 1024 * 1024 * 5 }; // 5 MB
    renderFileList({ files: [largeFile] });
    expect(screen.getByText('5120.00 KB')).toBeInTheDocument();
  });

  it('handles zero-sized files correctly', () => {
    const zeroFile = { name: 'empty-file.txt', size: 0 };
    renderFileList({ files: [zeroFile] });
    expect(screen.getByText('0.00 KB')).toBeInTheDocument();
  });

  it('renders multiple files with unique keys', () => {
    renderFileList({ files: mockFiles });
    const fileItems = screen.getAllByRole('listitem');
    expect(fileItems).toHaveLength(2);
    expect(fileItems[0]).not.toEqual(fileItems[1]);
  });

  it('verifies accessibility of remove button', () => {
    renderFileList({ files: mockFiles });
    const removeButtons = screen.getAllByRole('button', { name: /remove file/i });
    expect(removeButtons[0]).toHaveAttribute('aria-label', 'Remove file');
  });

  it('handles duplicate file names by using index in key', () => {
    const duplicateFiles = [
      { name: 'test-file.pdf', size: 1024 },
      { name: 'test-file.pdf', size: 2048 },
    ];
    renderFileList({ files: duplicateFiles });
    const fileItems = screen.getAllByRole('listitem');
    expect(fileItems).toHaveLength(2);
    expect(screen.getAllByText('test-file.pdf')).toHaveLength(2);
  });

  it('does not call removeFile when clicking disabled remove button', () => {
    renderFileList({ files: mockFiles, isProcessing: true });
    const removeButtons = screen.getAllByTestId('x-icon');
    fireEvent.click(removeButtons[0]);
    expect(mockRemoveFile).not.toHaveBeenCalled();
  });

  it('renders correctly with single file', () => {
    renderFileList({ files: [mockFiles[0]] });
    expect(screen.getByText('test-file-1.pdf')).toBeInTheDocument();
    expect(screen.queryByText('test-file-2.docx')).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('maintains scrollable container for many files', () => {
    const manyFiles = Array(10).fill().map((_, i) => ({
      name: `file-${i}.pdf`,
      size: 1024 * 100,
    }));
    renderFileList({ files: manyFiles });
    const scrollContainer = screen.getByRole('list').parentElement;
    expect(scrollContainer).toHaveClass('overflow-y-auto');
    expect(scrollContainer).toHaveClass('h-64');
    expect(screen.getAllByRole('listitem')).toHaveLength(10);
  });

  it('renders heading correctly', () => {
    renderFileList();
    expect(screen.getByText('Uploaded Files')).toBeInTheDocument();
    expect(screen.getByText('Uploaded Files')).toHaveClass('text-lg');
    expect(screen.getByText('Uploaded Files')).toHaveClass('font-semibold');
  });

  it('applies hover class to remove button on mouse over', () => {
    renderFileList({ files: mockFiles });
    const removeButtons = screen.getAllByRole('button', { name: /remove file/i });
    fireEvent.mouseOver(removeButtons[0]);
    expect(removeButtons[0]).toHaveClass('text-gray-400');
    // Note: Testing hover:text-red-500 is limited in JSDOM; we verify base class
  });

  it('renders file item with correct shadow and rounded classes', () => {
    renderFileList({ files: mockFiles });
    const fileItems = screen.getAllByRole('listitem');
    expect(fileItems[0]).toHaveClass('bg-white');
    expect(fileItems[0]).toHaveClass('p-3');
    expect(fileItems[0]).toHaveClass('rounded-md');
    expect(fileItems[0]).toHaveClass('shadow-sm');
  });

  it('renders file icon container with correct classes', () => {
    renderFileList({ files: mockFiles });
    const iconContainers = screen.getAllByTestId('file-down-icon').map((icon) => icon.parentElement);
    expect(iconContainers[0]).toHaveClass('bg-blue-100');
    expect(iconContainers[0]).toHaveClass('p-2');
    expect(iconContainers[0]).toHaveClass('rounded-md');
  });
});