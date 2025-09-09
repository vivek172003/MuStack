import * as XLSX from "xlsx";

// SQL injection patterns to check for
const SQL_INJECTION_PATTERNS = [
  /\b(SELECT|INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|EXEC|UNION|TRUNCATE)\b/i,
  /\b(FROM|INTO|WHERE|GROUP\s+BY|ORDER\s+BY|HAVING|JOIN|INNER\s+JOIN|OUTER\s+JOIN)\b/i,
  /\b(?:OR|AND)\b\s+['"][^'"\\]{1,100}['"]\s*[=<>]/i,
  /--/, // Inline comment
  /;/, // Statement chaining
  /\/\*[\s\S]{0,100}?\*\//, // Multiline comment, limited
  /\bSLEEP\s*\(\s*\d{1,3}\s*\)/i,
  /\bBENCHMARK\s*\(/i,
  /\bWAITFOR\s+DELAY\b/i,
  /\bxp_cmdshell\b/i,
  /\b1\s*=\s*1\b/i,
  /(['"])\s*OR\s*\1/i,
  /\bCASE\s+\w+\s+WHEN\b[\s\S]{0,100}?\bTHEN\b/i,
  /\bDECLARE\s+@\w+\b/i,
  /\bCONVERT\s*\(/i,
  /\bCAST\s*\(/i,
];

export const checkForSqlInjection = (text) => {
  if (!text || typeof text !== "string") return false;
  return SQL_INJECTION_PATTERNS.some((pattern) => pattern.test(text));
};

export const sanitizeSql = (text) => {
  if (!text || typeof text !== "string") return "";
  return text
    .replace(/'/g, "''")
    .replace(/;/g, "")
    .replace(/--/g, "")
    .replace(/\/\*/g, "")
    .replace(/\*\//g, "");
};

export const validateExcelContent = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: "array" });

        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        const issues = findSecurityIssues(jsonData);

        if (issues.length > 0) {
          reject({
            fileName: file.name,
            issues: issues,
          });
        } else {
          resolve(true);
        }
      } catch (error) {
        reject({
          fileName: file.name,
          issues: [
            {
              message: `Error parsing Excel file: ${error.message}`,
            },
          ],
        });
      }
    };

    reader.onerror = () => {
      reject({
        fileName: file.name,
        issues: [
          {
            message: "Error reading file",
          },
        ],
      });
    };

    reader.readAsArrayBuffer(file);
  });
};

const findSecurityIssues = (jsonData) => {
  const issues = [];

  jsonData.forEach((row, rowIndex) => {
    Object.entries(row).forEach(([key, value]) => {
      const strValue = String(value);

      if (checkForSqlInjection(strValue)) {
        issues.push({
          row: rowIndex + 2, // +2 because of 0-index and header row
          column: key,
          value: strValue,
          message: "Potential SQL injection detected",
          recommendedFix: sanitizeSql(strValue),
        });
      }
    });
  });

  return issues;
};

export const validateExcelFiles = async (excelFiles) => {
  return Promise.all(excelFiles.map((file) => validateExcelContent(file)));
};
