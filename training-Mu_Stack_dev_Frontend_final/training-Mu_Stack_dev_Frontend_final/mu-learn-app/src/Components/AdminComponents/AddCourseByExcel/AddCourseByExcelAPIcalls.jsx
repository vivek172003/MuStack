import axios from "axios";
import * as XLSX from "xlsx";

/**
 * Downloads an Excel template with the correct headers and validation for course management
 * @param {Object} options - Template options
 * @param {Array} options.courseHeaders - Headers for the course sheet
 * @param {Array} options.topicHeaders - Headers for the topic sheet
 * @param {Array} options.subtopicHeaders - Headers for the subtopic sheet
 * @param {Array} options.validDurationTypes - Valid values for Duration Type column
 */
export const downloadExcelTemplate = (options = {}) => {
  try {
    // Initialize workbook and prepare data
    const workbook = XLSX.utils.book_new();
    const { 
      courseHeaders, 
      topicHeaders, 
      subtopicHeaders, 
      validDurationTypes 
    } = getHeadersAndDefaults(options);
    
    // Create and configure all sheets
    const coursesSheet = createCourseSheet(courseHeaders, validDurationTypes);
    const topicsSheet = createTopicSheet(topicHeaders);
    const subtopicsSheet = createSubtopicSheet(subtopicHeaders);
    
    // Add empty template rows to each sheet
    addEmptyRows(coursesSheet, topicsSheet, subtopicsSheet, courseHeaders, topicHeaders);
    
    // Add sheets to workbook
    XLSX.utils.book_append_sheet(workbook, coursesSheet, "Courses");
    XLSX.utils.book_append_sheet(workbook, topicsSheet, "Topics");
    XLSX.utils.book_append_sheet(workbook, subtopicsSheet, "Subtopics");

    // Generate and download Excel file
    downloadWorkbook(workbook);
    
    return true;
  } catch (error) {
    console.error("Template download error:", error);
    throw new Error(`Failed to create template: ${error.message}`);
  }
};

/**
 * Get headers from options or use defaults
 */
const getHeadersAndDefaults = (options) => {
  const courseHeaders = options?.courseHeaders || [
    "Title",
    "Description",
    "Duration",
    "Duration Type",
    "Prerequisites",
    "Course_Overview",
    "Learning_Reasons",
    "Learning_Outcomes",
    "Comments"
  ];
  
  const topicHeaders = options?.topicHeaders || [
    "Topic", 
    "Description", 
    "Course", 
    "Comments"
  ];
  
  const subtopicHeaders = options?.subtopicHeaders || [
    "Subtopic Name", 
    "Topic", 
    "Subtopic Content"
  ];
  
  const validDurationTypes = options?.validDurationTypes || [
    "days", "weeks", "months", "years"
  ];

  return { courseHeaders, topicHeaders, subtopicHeaders, validDurationTypes };
};

/**
 * Get cell width based on header name
 */
const getCellWidth = (header) => {
  if (header === "Subtopic Content") return { wch: 70 };
  if (header === "Description") return { wch: 40 };
  if (header === "Course_Overview") return { wch: 40 };
  if (header === "Learning_Outcomes") return { wch: 40 };
  return { wch: Math.max(header.length + 5, 15) };
};

/**
 * Create header style object
 */
const getHeaderStyle = () => ({
  font: { bold: true, color: { rgb: "FFFFFF" } },
  fill: { fgColor: { rgb: "4472C4" } },
  alignment: { horizontal: "center", vertical: "center" },
  border: {
    top: { style: "thin" },
    bottom: { style: "thin" },
    left: { style: "thin" },
    right: { style: "thin" },
  }
});

/**
 * Apply header styles to a sheet
 */
const applyHeaderStyling = (sheet) => {
  const range = XLSX.utils.decode_range(sheet["!ref"] || "A1:Z1");
  const headerStyle = getHeaderStyle();
  
  for (let C = range.s.c; C <= range.e.c; ++C) {
    const cell_address = XLSX.utils.encode_cell({ r: 0, c: C });
    if (sheet[cell_address]) {
      sheet[cell_address].s = { ...headerStyle };
    }
  }
};

/**
 * Create course sheet with headers and styling
 */
const createCourseSheet = (courseHeaders, validDurationTypes) => {
  // Create sheet with headers
  const coursesSheet = XLSX.utils.aoa_to_sheet([courseHeaders]);
  
  // Set column widths
  coursesSheet["!cols"] = courseHeaders.map(getCellWidth);
  
  // Apply header styling
  applyHeaderStyling(coursesSheet);
  
  // Add example data for courses
  const exampleRow = Array(courseHeaders.length).fill("");
  exampleRow[0] = "Example Course";
  exampleRow[1] = "This is an example course description";
  exampleRow[2] = "2";
  exampleRow[3] = validDurationTypes[0]; // Use first valid duration type
  exampleRow[4] = "Basic programming knowledge";
  exampleRow[5] = "A comprehensive overview of the example course";
  exampleRow[6] = "Improve skills, gain knowledge, advance career";
  exampleRow[7] = "Understanding core concepts, practical application";
  
  XLSX.utils.sheet_add_aoa(coursesSheet, [exampleRow], {origin: 1});
  
  // Add comment to explain Duration Type validation
  addDurationTypeComment(coursesSheet, courseHeaders, validDurationTypes);
  
  return coursesSheet;
};

/**
 * Add comment for Duration Type validation
 */
const addDurationTypeComment = (sheet, headers, validTypes) => {
  const durationTypeColIndex = headers.indexOf("Duration Type");
  if (durationTypeColIndex !== -1) {
    const colLetter = String.fromCharCode(65 + durationTypeColIndex);
    const comment = {
      t: `Valid values: ${validTypes.join(', ')}`,
      a: 'System'
    };
    
    if (!sheet.comments) sheet.comments = {};
    sheet.comments[`${colLetter}1`] = comment;
  }
};

/**
 * Create topic sheet with headers and styling
 */
const createTopicSheet = (topicHeaders) => {
  // Create sheet with headers
  const topicsSheet = XLSX.utils.aoa_to_sheet([topicHeaders]);
  
  // Set column widths
  topicsSheet["!cols"] = topicHeaders.map(getCellWidth);
  
  // Apply header styling
  applyHeaderStyling(topicsSheet);
  
  // Add example data for topics
  const topicExampleRow = ["Example Topic", "Description of the topic", "Example Course", "Additional notes"];
  XLSX.utils.sheet_add_aoa(topicsSheet, [topicExampleRow], {origin: 1});
  
  return topicsSheet;
};

/**
 * Create subtopic sheet with headers and styling
 */
const createSubtopicSheet = (subtopicHeaders) => {
  // Create sheet with headers
  const subtopicsSheet = XLSX.utils.aoa_to_sheet([subtopicHeaders]);
  
  // Set column widths
  subtopicsSheet["!cols"] = subtopicHeaders.map(getCellWidth);
  
  // Apply header styling
  applyHeaderStyling(subtopicsSheet);
  
  // Add example data for subtopics
  const subtopicExampleRow = [
    "Example Subtopic", 
    "Example Topic", 
    "Title: Subtopic Overview\n\nContent: Detailed explanation of the subtopic content\n\nCode Snippet: console.log('Hello World');"
  ];
  XLSX.utils.sheet_add_aoa(subtopicsSheet, [subtopicExampleRow], {origin: 1});
  
  // Set row height for subtopic content
  subtopicsSheet["!rows"] = [{ hpt: 25 }, { hpt: 150 }];
  
  // Style subtopic content cell
  styleSubtopicContentCell(subtopicsSheet, 1, 2);
  
  return subtopicsSheet;
};

/**
 * Style a subtopic content cell
 */
const styleSubtopicContentCell = (sheet, row, col) => {
  const contentCell = XLSX.utils.encode_cell({ r: row, c: col });
  if (sheet[contentCell]) {
    sheet[contentCell].s = {
      alignment: { vertical: "top", wrapText: true },
      border: {
        top: { style: "thin" },
        bottom: { style: "thin" },
        left: { style: "thin" },
        right: { style: "thin" },
      },
    };
  }
};

/**
 * Add empty rows to all sheets
 */
const addEmptyRows = (coursesSheet, topicsSheet, subtopicsSheet, courseHeaders, topicHeaders) => {
  const rowCount = 4;
  
  // Add empty rows for courses
  for (let R = 2; R <= rowCount + 1; R++) {
    XLSX.utils.sheet_add_aoa(coursesSheet, [Array(courseHeaders.length).fill("")], {
      origin: { r: R, c: 0 },
    });
  }
  
  // Add empty rows for topics
  for (let R = 2; R <= rowCount + 1; R++) {
    XLSX.utils.sheet_add_aoa(topicsSheet, [Array(topicHeaders.length).fill("")], {
      origin: { r: R, c: 0 },
    });
  }
  
  // Add empty rows for subtopics with prepared format
  addEmptySubtopicRows(subtopicsSheet, rowCount);
};

/**
 * Add empty rows to subtopic sheet
 */
const addEmptySubtopicRows = (subtopicsSheet, rowCount) => {
  for (let R = 2; R <= rowCount + 1; R++) {
    XLSX.utils.sheet_add_aoa(subtopicsSheet, [
      ["", "", "Title:\n\nContent:\n\nCode Snippet:"]
    ], {
      origin: { r: R, c: 0 },
    });
    
    // Format subtopic content cells
    styleSubtopicContentCell(subtopicsSheet, R, 2);
    
    // Set row height
    if (!subtopicsSheet["!rows"]) subtopicsSheet["!rows"] = [];
    subtopicsSheet["!rows"][R] = { hpt: 150 };
  }
};

/**
 * Generate and download Excel workbook
 */
const downloadWorkbook = (workbook) => {
  // Generate Excel file
  const excelBuffer = XLSX.write(workbook, { 
    bookType: "xlsx", 
    type: "array",
    bookSST: false,
    cellDates: true,
    cellStyles: true
  });
  
  // Convert to Blob and create download link
  const blob = new Blob([excelBuffer], { 
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
  });
  
  // Create download link
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", "sample_courses.xlsx");
  document.body.appendChild(link);
  
  // Trigger download
  link.click();
  
  // Clean up
  setTimeout(() => {
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }, 100);
};

/**
 * Uploads and processes Excel files to add courses
 * @param {Array} files - Excel files to upload
 * @param {string} accessToken - User access token
 * @returns {Promise} - Processing result
 */
export const uploadCoursesFromExcel = async (files, accessToken) => {
  if (!files || files.length === 0) {
    throw new Error("No files provided");
  }

  if (!accessToken) {
    throw new Error("Authentication required. Please log in again.");
  }

  try {
    const allResults = [];

    for (const file of files) {
      const formData = new FormData();
      formData.append("file", file);

      console.log(`Sending file: ${file.name} to backend`);

      const response = await axios.post(
        `${import.meta.env.VITE_API_COURSES}/upload`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      console.log("Backend response:", response.data);
      allResults.push({ fileName: file.name, ...response.data });
    }

    return combineResults(allResults);
  } catch (error) {
    console.error("Upload error:", error.response?.data || error.message);
    throw error;
  }
};

// Helper function to combine results from multiple files
const combineResults = (results) => {
  if (results.length === 0) return null;
  if (results.length === 1) return results[0];

  // Combine multiple file results
  const combined = {
    statusCode: 201,
    statusMessage: "Created",
    responseBody: {
      courses: [],
      failed: [],
      message: "",
    },
  };

  let successCount = 0;
  let failCount = 0;

  results.forEach((result) => {
    if (result.responseBody?.courses) {
      combined.responseBody.courses = [
        ...combined.responseBody.courses,
        ...result.responseBody.courses,
      ];
      successCount += result.responseBody.courses.length;
    }

    if (result.responseBody?.failed) {
      combined.responseBody.failed = [
        ...combined.responseBody.failed,
        ...result.responseBody.failed,
      ];
      failCount += result.responseBody.failed.length;
    }
  });

  combined.responseBody.message =
    `Successfully imported ${successCount} courses with their respective topics and subtopics` +
    (failCount > 0 ? `. Failed to import ${failCount} courses.` : "");

  return combined;
};