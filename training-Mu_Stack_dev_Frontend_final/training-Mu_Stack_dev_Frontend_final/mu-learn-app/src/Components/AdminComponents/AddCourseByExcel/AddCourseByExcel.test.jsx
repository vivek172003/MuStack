import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { toast } from 'react-toastify';
import { configureStore } from '@reduxjs/toolkit';
import AddCourseByExcel from './AddCourseByExcel';
import * as apiCalls from './AddCourseByExcelAPIcalls';
import * as fileValidation from './fileValidationUtils';
import FileList from './FileListComponent';
import ImportResultsPopup from './ImportResultsPopup';
import '@testing-library/jest-dom';

// Mock Redux store
const mockStore = configureStore({
  reducer: {
    auth: (state = { user: { sessionID: 'mock-session-token' } }) => state,
  },
});

// Mock dependencies
vi.mock('react-toastify', () => ({
  toast: {
    info: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('./AddCourseByExcelAPIcalls', () => ({
  uploadCoursesFromExcel: vi.fn(),
  downloadExcelTemplate: vi.fn(),
}));

vi.mock('./fileValidationUtils', () => ({
  validateExcelFiles: vi.fn(),
}));

vi.mock('./FileListComponent', () => ({
  default: vi.fn(({ files, removeFile, processFiles, isProcessing }) => (
    <div data-testid="file-list">
      {files.map((file, index) => (
        <div key={index}>
          {file.name}
          <button onClick={() => removeFile(index)}>Remove</button>
        </div>
      ))}
      <button
        onClick={processFiles}
        disabled={isProcessing || files.length === 0}
        data-testid="process-files"
      >
        Process Files
      </button>
    </div>
  )),
}));

vi.mock('./ImportResultsPopup', () => ({
  default: vi.fn(({ resultPopup, closePopup }) =>
    resultPopup.show ? (
      <div data-testid="result-popup">
        <button onClick={closePopup}>Close</button>
      </div>
    ) : null,
  ),
}));

// Mock SVG assets
vi.mock('../../../assets/AssetsImport', () => ({
  Upload: () => <svg data-testid="upload-icon" />,
  FileDown: () => <svg data-testid="file-down-icon" />,
  CheckCircle: () => <svg data-testid="check-circle-icon" />,
  AlertCircle: () => <svg data-testid="alert-circle-icon" />,
}));

describe('AddCourseByExcel', () => {
  let user;

  beforeEach(() => {
    user = userEvent.setup();
    vi.clearAllMocks();
    // Mock sessionStorage
    vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('mock-session-token');
  });

  afterEach(() => {
    vi.spyOn(Storage.prototype, 'getItem').mockRestore();
  });

  const renderComponent = () =>
    render(
      <Provider store={mockStore}>
        <AddCourseByExcel />
      </Provider>,
    );

  it('renders the component correctly', () => {
    renderComponent();
    expect(screen.getByText('Course Management')).toBeInTheDocument();
    expect(screen.getByText('Upload Course Data')).toBeInTheDocument();
    expect(screen.getByText('Excel Template Guide')).toBeInTheDocument();
    expect(screen.getByText('Download Excel Template')).toBeInTheDocument();
    expect(screen.getByTestId('file-list')).toBeInTheDocument();
  });

  it('displays drag and drop area with correct instructions', () => {
    renderComponent();
    expect(
      screen.getByText('Drag & drop Excel files here, or click to select files'),
    ).toBeInTheDocument();
    
    // Fix: Use a more flexible approach for matching the text
    const excelFilesText = screen.getByText('Only Excel (.xls, .xlsx) files are accepted');
    expect(excelFilesText).toBeInTheDocument();
    
    expect(
      screen.getByText('Files will be validated for security issues before processing'),
    ).toBeInTheDocument();
  });

  it('handles drag over and drag leave events', async () => {
    renderComponent();
    const dropArea = screen.getByLabelText('Upload Excel files');

    fireEvent.dragOver(dropArea);
    expect(dropArea).toHaveClass('border-blue-500');

    fireEvent.dragLeave(dropArea);
    expect(dropArea).not.toHaveClass('border-blue-500');
  });

  it('handles file drop with valid Excel files', async () => {
    renderComponent();
    const dropArea = screen.getByLabelText('Upload Excel files');
    const file = new File(['content'], 'test.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    fileValidation.validateExcelFiles.mockResolvedValue();

    fireEvent.drop(dropArea, {
      dataTransfer: { files: [file] },
    });

    await waitFor(
      () => {
        expect(fileValidation.validateExcelFiles).toHaveBeenCalledWith([file]);
        expect(toast.info).toHaveBeenCalledWith('Validating Excel files for security issues...');
        expect(toast.success).toHaveBeenCalledWith('Files uploaded and validated successfully!');
        expect(screen.getByTestId('file-list')).toHaveTextContent('test.xlsx');
        expect(screen.getByTestId('check-circle-icon')).toBeInTheDocument();
        expect(
          screen.getByText('Files validated successfully! No security issues found.'),
        ).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
  });

  it('rejects non-Excel files on drop', async () => {
    renderComponent();
    const dropArea = screen.getByLabelText('Upload Excel files');
    const file = new File(['content'], 'test.txt', { type: 'text/plain' });

    fireEvent.drop(dropArea, {
      dataTransfer: { files: [file] },
    });

    await waitFor(
      () => {
        expect(toast.error).toHaveBeenCalled();
        expect(screen.getByTestId('alert-circle-icon')).toBeInTheDocument();
        expect(screen.getByText('Please upload Excel files only.')).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
  });

  it('handles file input change with valid Excel files', async () => {
    renderComponent();
    const fileInput = screen.getByLabelText('Upload Excel files').querySelector('input');
    const file = new File(['content'], 'test.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    fileValidation.validateExcelFiles.mockResolvedValue();

    await user.upload(fileInput, file);

    await waitFor(
      () => {
        expect(fileValidation.validateExcelFiles).toHaveBeenCalledWith([file]);
        expect(toast.success).toHaveBeenCalledWith('Files uploaded and validated successfully!');
        expect(screen.getByTestId('file-list')).toHaveTextContent('test.xlsx');
      },
      { timeout: 3000 },
    );
  });

  it('handles validation errors during file upload', async () => {
    renderComponent();
    const dropArea = screen.getByLabelText('Upload Excel files');
    const file = new File(['content'], 'test.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    const validationError = {
      fileName: 'test.xlsx',
      issues: [
        {
          row: 2,
          column: 'Title',
          message: 'Invalid content',
          value: 'Suspicious script',
          recommendedFix: 'Safe title',
        },
      ],
    };
    fileValidation.validateExcelFiles.mockRejectedValueOnce(validationError);

    fireEvent.drop(dropArea, {
      dataTransfer: { files: [file] },
    });

    await waitFor(
      () => {
        expect(toast.info).toHaveBeenCalledWith('Validating Excel files for security issues...');
        // Fix: Use a more flexible approach for checking the toast.error call
        expect(toast.error).toHaveBeenCalled();
        expect(toast.error.mock.calls[0][0]).toBe('Security issue in test.xlsx. File rejected.');
        
        expect(screen.getByTestId('result-popup')).toBeInTheDocument();
        expect(screen.getByTestId('alert-circle-icon')).toBeInTheDocument();
        expect(
          screen.getByText('Security issues detected in file. Please check and fix the issues.'),
        ).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
  });

  it('removes a file from the file list', async () => {
    renderComponent();
    const file = new File(['content'], 'test.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    fileValidation.validateExcelFiles.mockResolvedValue();

    fireEvent.drop(screen.getByLabelText('Upload Excel files'), {
      dataTransfer: { files: [file] },
    });

    await waitFor(
      () => {
        expect(screen.getByTestId('file-list')).toHaveTextContent('test.xlsx');
      },
      { timeout: 3000 },
    );

    await user.click(screen.getByText('Remove'));

    await waitFor(
      () => {
        expect(screen.getByTestId('file-list')).not.toHaveTextContent('test.xlsx');
      },
      { timeout: 3000 },
    );
  });

  it('downloads the Excel template', async () => {
    renderComponent();
    apiCalls.downloadExcelTemplate.mockResolvedValue();

    await user.click(screen.getByText('Download Excel Template'));

    await waitFor(
      () => {
        expect(toast.info).toHaveBeenCalledWith('Creating template...');
        expect(apiCalls.downloadExcelTemplate).toHaveBeenCalledWith({
          courseHeaders: [
            'Title',
            'Description',
            'Duration',
            'Duration Type',
            'Prerequisites',
            'Course_Overview',
            'Learning_Reasons',
            'Learning_Outcomes',
            'Comments',
          ],
          topicHeaders: ['Topic', 'Description', 'Course', 'Comments'],
          subtopicHeaders: ['Subtopic Name', 'Topic', 'Subtopic Content'],
          validDurationTypes: ['days', 'weeks', 'months', 'years'],
        });
        expect(toast.success).toHaveBeenCalledWith('Template downloaded successfully!');
      },
      { timeout: 3000 },
    );
  });

  it('handles download template errors', async () => {
    renderComponent();
    apiCalls.downloadExcelTemplate.mockImplementationOnce(() => {
      throw new Error('Download failed');
    });

    await user.click(screen.getByText('Download Excel Template'));

    await waitFor(
      () => {
        expect(toast.info).toHaveBeenCalledWith('Creating template...');
        expect(toast.error).toHaveBeenCalledWith('Error creating template: Download failed');
      },
      { timeout: 3000 },
    );
  });

  it('disables download button while downloading', async () => {
    renderComponent();
    const downloadButton = screen.getByText('Download Excel Template');

    await user.click(downloadButton);

    await waitFor(
      () => {
        expect(downloadButton).toBeDisabled();
        expect(downloadButton).toHaveTextContent('Creating Template...');
      },
      { timeout: 3000 },
    );
  });

  it('processes files successfully', async () => {
    renderComponent();
    const file = new File(['content'], 'test.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    fileValidation.validateExcelFiles.mockResolvedValue();
    apiCalls.uploadCoursesFromExcel.mockResolvedValue({
      statusCode: 200,
      statusMessage: 'Success',
      responseBody: { message: 'Processed', courses: [], failed: [] },
    });

    fireEvent.drop(screen.getByLabelText('Upload Excel files'), {
      dataTransfer: { files: [file] },
    });

    await waitFor(
      () => {
        expect(screen.getByTestId('file-list')).toHaveTextContent('test.xlsx');
      },
      { timeout: 3000 },
    );

    await user.click(screen.getByTestId('process-files'));

    await waitFor(
      () => {
        expect(apiCalls.uploadCoursesFromExcel).toHaveBeenCalledWith([file], 'mock-session-token');
        expect(toast.success).toHaveBeenCalledWith('Processed test.xlsx successfully!');
        expect(screen.getByTestId('result-popup')).toBeInTheDocument();
        expect(screen.getByTestId('file-list')).not.toHaveTextContent('test.xlsx');
      },
      { timeout: 3000 },
    );
  });

  it('handles file processing errors', async () => {
    renderComponent();
    const file = new File(['content'], 'test.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    fileValidation.validateExcelFiles.mockResolvedValue();
    apiCalls.uploadCoursesFromExcel.mockRejectedValue(new Error('Processing failed'));

    fireEvent.drop(screen.getByLabelText('Upload Excel files'), {
      dataTransfer: { files: [file] },
    });

    await waitFor(
      () => {
        expect(screen.getByTestId('file-list')).toHaveTextContent('test.xlsx');
      },
      { timeout: 3000 },
    );

    await user.click(screen.getByTestId('process-files'));

    await waitFor(
      () => {
        expect(screen.getByTestId('result-popup')).toBeInTheDocument();
        expect(screen.getByTestId('file-list')).toHaveTextContent('test.xlsx');
      },
      { timeout: 3000 },
    );
  });

  it('disables process files button when no files or processing', async () => {
    renderComponent();
    expect(screen.getByTestId('process-files')).toBeDisabled();

    const file = new File(['content'], 'test.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    fileValidation.validateExcelFiles.mockResolvedValue();

    fireEvent.drop(screen.getByLabelText('Upload Excel files'), {
      dataTransfer: { files: [file] },
    });

    await waitFor(
      () => {
        expect(screen.getByTestId('process-files')).not.toBeDisabled();
      },
      { timeout: 3000 },
    );
  });

  it('closes the result popup', async () => {
    renderComponent();
    const file = new File(['content'], 'test.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    fileValidation.validateExcelFiles.mockResolvedValue();
    apiCalls.uploadCoursesFromExcel.mockResolvedValue({
      statusCode: 200,
      statusMessage: 'Success',
      responseBody: { message: 'Processed', courses: [], failed: [] },
    });

    fireEvent.drop(screen.getByLabelText('Upload Excel files'), {
      dataTransfer: { files: [file] },
    });

    await waitFor(
      () => {
        expect(screen.getByTestId('file-list')).toHaveTextContent('test.xlsx');
      },
      { timeout: 3000 },
    );

    await user.click(screen.getByTestId('process-files'));

    await waitFor(
      () => {
        expect(screen.getByTestId('result-popup')).toBeInTheDocument();
      },
      { timeout: 3000 },
    );

    await user.click(screen.getByText('Close'));

    await waitFor(
      () => {
        expect(screen.queryByTestId('result-popup')).not.toBeInTheDocument();
      },
      { timeout: 3000 },
    );
  });

  it('resets file input after file selection', async () => {
    renderComponent();
    const fileInput = screen.getByLabelText('Upload Excel files').querySelector('input');
    const file = new File(['content'], 'test.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    fileValidation.validateExcelFiles.mockResolvedValue();

    await user.upload(fileInput, file);

    await waitFor(
      () => {
        expect(fileInput.value).toBe('');
      },
      { timeout: 3000 },
    );
  });

  it('uses sessionStorage token when Redux token is unavailable', async () => {
    const noTokenStore = configureStore({
      reducer: {
        auth: (state = { user: null }) => state,
      },
    });

    render(
      <Provider store={noTokenStore}>
        <AddCourseByExcel />
      </Provider>,
    );

    const file = new File(['content'], 'test.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    fileValidation.validateExcelFiles.mockResolvedValue();
    apiCalls.uploadCoursesFromExcel.mockResolvedValue({
      statusCode: 200,
      statusMessage: 'Success',
      responseBody: { message: 'Processed', courses: [], failed: [] },
    });

    fireEvent.drop(screen.getByLabelText('Upload Excel files'), {
      dataTransfer: { files: [file] },
    });

    await waitFor(
      () => {
        expect(screen.getByTestId('file-list')).toHaveTextContent('test.xlsx');
      },
      { timeout: 3000 },
    );

    await user.click(screen.getByTestId('process-files'));

    await waitFor(
      () => {
        expect(Storage.prototype.getItem).toHaveBeenCalledWith('sessionID');
        expect(apiCalls.uploadCoursesFromExcel).toHaveBeenCalledWith(
          [file],
          'mock-session-token',
        );
      },
      { timeout: 3000 },
    );
  });

  it('displays template guide information correctly', () => {
    renderComponent();
    expect(screen.getByText('The file has 3 sheets:')).toBeInTheDocument();
    expect(screen.getByText('Courses')).toBeInTheDocument();
    expect(screen.getAllByText('Topics')[0]).toBeInTheDocument(); // Use getAllByText for Topics
    expect(screen.getByText('Subtopics')).toBeInTheDocument();
    expect(screen.getByText(/Duration Type must be one of:/)).toBeInTheDocument();
  });
});