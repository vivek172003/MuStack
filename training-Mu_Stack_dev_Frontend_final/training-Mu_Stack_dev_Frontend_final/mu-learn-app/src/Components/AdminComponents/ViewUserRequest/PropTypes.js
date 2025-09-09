import PropTypes from "prop-types";

// Shared PropTypes for components
export const RequestPropType = PropTypes.shape({
  userRequestID: PropTypes.number.isRequired,
  employeeID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
    .isRequired,
  employeeName: PropTypes.string.isRequired,
  emailID: PropTypes.string,
  email: PropTypes.string, // Some APIs might return email instead of emailID
  createdDate: PropTypes.string.isRequired,
  requestStatusComment: PropTypes.string,
});

export const RolePropType = PropTypes.shape({
  roleID: PropTypes.number.isRequired,
  roleName: PropTypes.string.isRequired,
});

export const ColumnPropType = PropTypes.shape({
  key: PropTypes.string.isRequired,
  header: PropTypes.string.isRequired,
});
