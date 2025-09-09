import React from 'react';
import PropTypes from 'prop-types';

const ForumTabs = ({ activeTab, onTabChange, userPermissions }) => {
  const { ViewAllQuestions, ViewMyQuestions, ViewMyReplies } = userPermissions;

  const renderTabButton = (tabId, label, visible) => {
    if (!visible) return null;

    return (
      <button
        onClick={() => onTabChange(tabId)}
        className={`px-3 py-3 rounded-[15px] transition-colors duration-200 bg-gray-700 text-l ${
          activeTab === tabId
            ? 'bg-purple-600 text-white font-bold'
            : 'bg-gray-700 text-gray-300 font-bold hover:bg-gray-300 hover:text-purple-600 hover:font-bold'
        }`}
        aria-selected={activeTab === tabId}
        role="tab"
      >
        {label}
      </button>
    );
  };

  return (
    <div className="flex flex-wrap mb-2 gap-2" role="tablist">
      {renderTabButton('all', 'All Queries', ViewAllQuestions)}
      {renderTabButton('myQueries', 'My Queries', ViewMyQuestions)}
      {renderTabButton('myReplies', 'My Replies', ViewMyReplies)}
    </div>
  );
};

ForumTabs.propTypes = {
  activeTab: PropTypes.string.isRequired,
  onTabChange: PropTypes.func.isRequired,
  userPermissions: PropTypes.shape({
    ViewAllQuestions: PropTypes.bool,
    ViewMyQuestions: PropTypes.bool,
    ViewMyReplies: PropTypes.bool
  }).isRequired
};

export default ForumTabs;