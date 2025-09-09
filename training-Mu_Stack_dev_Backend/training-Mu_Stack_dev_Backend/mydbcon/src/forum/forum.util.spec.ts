import { ForumUtils } from './forum.utils';

describe('ForumUtils', () => {
  let forumUtils: ForumUtils;

  beforeEach(() => {
    forumUtils = new ForumUtils();
  });

  describe('processReplies', () => {
    it('should process replies and group them by user', () => {
      const replies = [
        {
          pk_forum_reply_id: 1,
          reply_text: 'Reply 1',
          created_date: '2023-01-01',
          updated_date: '2023-01-02',
          upvote_count: 2,
          user: { pk_user_id: 1, employee_name: 'User 1' },
          upVote: [{ fk_user_id: 2 }, { fk_user_id: 3 }],
        },
        {
          pk_forum_reply_id: 2,
          reply_text: 'Reply 2',
          created_date: '2023-01-03',
          updated_date: '2023-01-04',
          upvote_count: 1,
          user: { pk_user_id: 1, employee_name: 'User 1' },
          upVote: [{ fk_user_id: 1 }],
        },
      ];
      const currentUserId = 1;

      const result = forumUtils['processReplies'](replies, currentUserId);

      expect(result.size).toBe(1);
      const userReplies = result.get(1);
      expect(userReplies).toEqual({
        userID: 1,
        userName: 'User 1',
        repliesDetails: [
          {
            forumReplyID: 1,
            forumReplyText: 'Reply 1',
            createdDate: '2023-01-01',
            updatedDate: '2023-01-02',
            likesCounter: 2,
            isLikedByUser: false,
          },
          {
            forumReplyID: 2,
            forumReplyText: 'Reply 2',
            createdDate: '2023-01-03',
            updatedDate: '2023-01-04',
            likesCounter: 1,
            isLikedByUser: true,
          },
        ],
      });
    });

    it('should skip replies with missing user details', () => {
      const replies = [
        {
          pk_forum_reply_id: 1,
          reply_text: 'Reply 1',
          created_date: '2023-01-01',
          updated_date: '2023-01-02',
          upvote_count: 0,
          user: null,
          upVote: [],
        },
      ];
      const currentUserId = 1;

      const result = forumUtils['processReplies'](replies, currentUserId);

      expect(result.size).toBe(0);
    });

    it('should handle empty replies array', () => {
      const result = forumUtils['processReplies']([], 1);
      expect(result.size).toBe(0);
    });

    it('should handle replies with no upVotes', () => {
      const replies = [
        {
          pk_forum_reply_id: 1,
          reply_text: 'Reply 1',
          created_date: '2023-01-01',
          updated_date: '2023-01-02',
          upvote_count: 0,
          user: { pk_user_id: 1, employee_name: 'User 1' },
          upVote: null,
        },
      ];
      const currentUserId = 1;

      const result = forumUtils['processReplies'](replies, currentUserId);

      expect(result.size).toBe(1);
      const userReplies = result.get(1);
      expect(userReplies.repliesDetails[0].isLikedByUser).toBe(false);
    });
  });

  describe('createForumObject', () => {
    it('should create a formatted forum object with replies', () => {
      const forum = {
        pk_forum_id: 1,
        forum_title: 'Test Forum',
        forum_text: 'Test description',
        created_by: 1,
        created_date: '2023-01-01',
        updated_by: 1,
        updated_date: '2023-01-02',
      };
      const replyData = new Map([
        [
          1,
          {
            userID: 1,
            userName: 'User 1',
            repliesDetails: [{ forumReplyID: 1, forumReplyText: 'Reply 1' }],
          },
        ],
      ]);

      const result = forumUtils['createForumObject'](forum, replyData);

      expect(result).toEqual({
        forumID: 1,
        forumTitle: 'Test Forum',
        forumText: 'Test description',
        createdBy: 1,
        createdDate: '2023-01-01',
        updatedBy: 1,
        updatedDate: '2023-01-02',
        replies: [
          {
            userID: 1,
            userName: 'User 1',
            repliesDetails: [{ forumReplyID: 1, forumReplyText: 'Reply 1' }],
          },
        ],
      });
    });

    it('should handle empty reply data', () => {
      const forum = {
        pk_forum_id: 1,
        forum_title: 'Test Forum',
        forum_text: 'Test description',
        created_by: 1,
        created_date: '2023-01-01',
        updated_by: 1,
        updated_date: '2023-01-02',
      };
      const replyData = new Map();

      const result = forumUtils['createForumObject'](forum, replyData);

      expect(result.replies).toEqual([]);
    });
  });

  describe('getForumReplies', () => {
    it('should return forum replies when allReplies is not provided', () => {
      const forum = {
        pk_forum_id: 1,
        forumReply: [
          { pk_forum_reply_id: 1, reply_text: 'Reply 1', created_date: '2023-01-01' },
          { pk_forum_reply_id: 2, reply_text: 'Reply 2', created_date: '2023-01-02' },
        ],
      };

      const result = forumUtils['getForumReplies'](forum);

      expect(result).toEqual([
        { pk_forum_reply_id: 1, reply_text: 'Reply 1', created_date: '2023-01-01' },
        { pk_forum_reply_id: 2, reply_text: 'Reply 2', created_date: '2023-01-02' },
      ]);
    });

    it('should return filtered and sorted replies when allReplies is provided', () => {
      const forum = { pk_forum_id: 1 };
      const allReplies = [
        { pk_forum_reply_id: 1, reply_text: 'Reply 1', created_date: '2023-01-02', forum: { pk_forum_id: 1 } },
        { pk_forum_reply_id: 2, reply_text: 'Reply 2', created_date: '2023-01-01', forum: { pk_forum_id: 1 } },
        { pk_forum_reply_id: 3, reply_text: 'Reply 3', created_date: '2023-01-03', forum: { pk_forum_id: 2 } },
      ];

      const result = forumUtils['getForumReplies'](forum, allReplies);

      expect(result).toEqual([
        { pk_forum_reply_id: 1, reply_text: 'Reply 1', created_date: '2023-01-02', forum: { pk_forum_id: 1 } },
        { pk_forum_reply_id: 2, reply_text: 'Reply 2', created_date: '2023-01-01', forum: { pk_forum_id: 1 } },
      ]);
    });

    it('should return empty array if no replies match', () => {
      const forum = { pk_forum_id: 1 };
      const allReplies = [
        { pk_forum_reply_id: 3, reply_text: 'Reply 3', created_date: '2023-01-03', forum: { pk_forum_id: 2 } },
      ];

      const result = forumUtils['getForumReplies'](forum, allReplies);

      expect(result).toEqual([]);
    });

    it('should return empty array if forum has no replies', () => {
      const forum = { pk_forum_id: 1, forumReply: null };

      const result = forumUtils['getForumReplies'](forum);

      expect(result).toEqual([]);
    });
  });

  describe('formatForumsByUser', () => {
    const forums = [
      {
        pk_forum_id: 1,
        forum_title: 'Forum 1',
        forum_text: 'Description 1',
        fk_course_id: 1,
        created_by: 1,
        created_date: '2023-01-01',
        updated_by: 1,
        updated_date: '2023-01-02',
        userDetails: { pk_user_id: 1, employee_name: 'User 1' },
        course: { course_title: 'Course 1' },
        forumReply: [
          { pk_forum_reply_id: 1, reply_text: 'Reply 1', created_date: '2023-01-03', user: { pk_user_id: 1, employee_name: 'User 1' }, upVote: [], upvote_count: 0 },
        ],
      },
    ];
    const currentUserId = 1;

    it('should format forums by user', () => {
      const result = forumUtils.formatForumsByUser(forums, currentUserId);

      expect(result).toEqual([
        {
          userID: 1,
          userName: 'User 1',
          courseDetails: [
            {
              courseID: 1,
              courseName: 'Course 1',
              forumDetails: [
                {
                  forumID: 1,
                  forumTitle: 'Forum 1',
                  forumText: 'Description 1',
                  createdBy: 1,
                  createdDate: '2023-01-01',
                  updatedBy: 1,
                  updatedDate: '2023-01-02',
                  replies: [
                    {
                      userID: 1,
                      userName: 'User 1',
                      repliesDetails: [
                        {
                          forumReplyID: 1,
                          forumReplyText: 'Reply 1',
                          createdDate: '2023-01-03',
                          updatedDate: undefined,
                          likesCounter: 0,
                          isLikedByUser: false,
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ]);
    });

    it('should skip forums with missing user details', () => {
      const invalidForums = [{ ...forums[0], userDetails: null }];

      const result = forumUtils.formatForumsByUser(invalidForums, currentUserId);

      expect(result).toEqual([]);
    });

    it('should handle empty forums array', () => {
      const result = forumUtils.formatForumsByUser([], currentUserId);
      expect(result).toEqual([]);
    });

    it('should skip forums with no replies when allReplies is provided', () => {
      const forumNoReplies = [{ ...forums[0], forumReply: [] }];
      const allReplies = [];

      const result = forumUtils.formatForumsByUser(forumNoReplies, currentUserId, allReplies);

      expect(result).toEqual([]);
    });

    it('should format forums with custom replies', () => {
      const allReplies = [
        {
          pk_forum_reply_id: 2,
          reply_text: 'Custom Reply',
          created_date: '2023-01-04',
          user: { pk_user_id: 1, employee_name: 'User 1' },
          upVote: [],
          upvote_count: 0,
          forum: { pk_forum_id: 1 },
        },
      ];

      const result = forumUtils.formatForumsByUser(forums, currentUserId, allReplies);

      expect(result[0].courseDetails[0].forumDetails[0].replies[0].repliesDetails[0]).toEqual({
        forumReplyID: 2,
        forumReplyText: 'Custom Reply',
        createdDate: '2023-01-04',
        updatedDate: undefined,
        likesCounter: 0,
        isLikedByUser: false,
      });
    });
  });

  describe('formatForumsByCourse', () => {
    const forums = [
      {
        pk_forum_id: 1,
        forum_title: 'Forum 1',
        forum_text: 'Description 1',
        fk_course_id: 1,
        created_by: 1,
        created_date: '2023-01-01',
        updated_by: 1,
        updated_date: '2023-01-02',
        userDetails: { pk_user_id: 1, employee_name: 'User 1' },
        course: { course_title: 'Course 1' },
        forumReply: [
          { pk_forum_reply_id: 1, reply_text: 'Reply 1', created_date: '2023-01-03', user: { pk_user_id: 1, employee_name: 'User 1' }, upVote: [], upvote_count: 0 },
        ],
      },
    ];
    const currentUserId = 1;

    it('should format forums by course', () => {
      const result = forumUtils.formatForumsByCourse(forums, currentUserId);

      expect(result).toEqual([
        {
          courseID: 1,
          courseName: 'Course 1',
          userDetails: [
            {
              userID: 1,
              userName: 'User 1',
              forumDetails: [
                {
                  forumID: 1,
                  forumTitle: 'Forum 1',
                  forumText: 'Description 1',
                  createdBy: 1,
                  createdDate: '2023-01-01',
                  updatedBy: 1,
                  updatedDate: '2023-01-02',
                  replies: [
                    {
                      userID: 1,
                      userName: 'User 1',
                      repliesDetails: [
                        {
                          forumReplyID: 1,
                          forumReplyText: 'Reply 1',
                          createdDate: '2023-01-03',
                          updatedDate: undefined,
                          likesCounter: 0,
                          isLikedByUser: false,
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ]);
    });

    it('should skip forums with missing course or user details', () => {
      const invalidForums = [
        { ...forums[0], course: null },
        { ...forums[0], userDetails: null },
        { ...forums[0], fk_course_id: null },
      ];

      const result = forumUtils.formatForumsByCourse(invalidForums, currentUserId);

      expect(result).toEqual([]);
    });

    it('should handle empty forums array', () => {
      const result = forumUtils.formatForumsByCourse([], currentUserId);
      expect(result).toEqual([]);
    });
  });

  describe('formatForumsByUserWithCustomReplies', () => {
    it('should delegate to formatForumsByUser with allReplies', () => {
      const forums = [
        {
          pk_forum_id: 1,
          forum_title: 'Forum 1',
          userDetails: { pk_user_id: 1, employee_name: 'User 1' },
          course: { course_title: 'Course 1' },
          fk_course_id: 1,
        },
      ];
      const allReplies = [
        { pk_forum_reply_id: 1, reply_text: 'Reply 1', created_date: '2023-01-01', user: { pk_user_id: 1, employee_name: 'User 1' }, forum: { pk_forum_id: 1 }, upVote: [], upvote_count: 0 },
      ];
      const currentUserId = 1;

      jest.spyOn(forumUtils, 'formatForumsByUser').mockReturnValue([{ userID: 1, userName: 'User 1', courseDetails: [] }]);

      const result = forumUtils.formatForumsByUserWithCustomReplies(forums, currentUserId, allReplies);

      expect(forumUtils.formatForumsByUser).toHaveBeenCalledWith(forums, currentUserId, allReplies);
      expect(result).toEqual([{ userID: 1, userName: 'User 1', courseDetails: [] }]);
    });
  });
});