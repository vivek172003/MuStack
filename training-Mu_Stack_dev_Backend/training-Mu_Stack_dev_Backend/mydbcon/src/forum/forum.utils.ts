import { Injectable } from '@nestjs/common';

@Injectable()
export class ForumUtils {
  /**
   * Process forum replies and group them by user
   * @param replies - Array of forum reply entities
   * @param currentUserId - Current user ID for tracking likes
   * @returns Map of replies grouped by user
   */
  private processReplies(replies: any[], currentUserId: number): Map<number, any> {
    const replyMap = new Map<number, any>();
    
    replies.forEach(reply => { //gointhrough each iteam in the replies array
      const replyUserId = reply.user?.pk_user_id;
      const replyUserName = reply.user?.employee_name;

      if (!replyUserId || !replyUserName) return; // Skip if reply user details are missing

      //check if the reply user is already in the map
      // If not, add them to the map
      if (!replyMap.has(replyUserId)) {
        replyMap.set(replyUserId, {  //for adding the user to the map
          userID: replyUserId,
          userName: replyUserName,
          repliesDetails: []
        });
      }

      const userReplies = replyMap.get(replyUserId); //get the user from the map
      const isLikedByUser = reply.upVote && Array.isArray(reply.upVote)  //reply.upVote exists and is an array.
        ? reply.upVote.some((upvote: { fk_user_id: number; }) => upvote && upvote.fk_user_id === currentUserId) // Check if the current user has liked this reply
        : false;

      userReplies.repliesDetails.push({
        forumReplyID: reply.pk_forum_reply_id,
        forumReplyText: reply.reply_text,
        createdDate: reply.created_date,
        updatedDate: reply.updated_date,
        likesCounter: reply.upvote_count,
        isLikedByUser
      });
    });

    return replyMap;
  }

  /**
   * Create forum object with replies
   * @param forum - Forum entity
   * @param replyData - Processed reply data
   * @returns Formatted forum object
   */
  private createForumObject(forum: any, replyData: Map<number, any>): any {  //replydata is a map of replies with userID as key
    return {
      forumID: forum.pk_forum_id,
      forumTitle: forum.forum_title,
      forumText: forum.forum_text,
      createdBy: forum.created_by,
      createdDate: forum.created_date,
      updatedBy: forum.updated_by,
      updatedDate: forum.updated_date,
      replies: Array.from(replyData.values())
    };
  }

  /**
   * Get forum replies for processing
   * @param forum - Forum entity 
   * @param allReplies - Optional array of all replies (for custom reply filtering)
   * @returns Array of replies for the forum
   */
  private getForumReplies(forum: any, allReplies?: any[]): any[] {
    if (allReplies) {
      // Filter replies for this specific forum from all replies
      return allReplies
        .filter(reply => reply.forum?.pk_forum_id === forum.pk_forum_id)
        .sort((a, b) => new Date(b.created_date).getTime() - new Date(a.created_date).getTime());
    }
    
    // Use the forum's own replies
    return forum.forumReply || [];
  }

  /**
   * Format forums grouped by user and course
   * @param forums - Array of forum entities
   * @param currentUserId - Current user ID for tracking likes
   * @param allReplies - Optional array of all replies for custom filtering
   * @returns Formatted forum data grouped by user
   */
  formatForumsByUser(forums: any[], currentUserId: number, allReplies?: any[]): any[] { //this function is used to format the forums by userId in getting the forum based on the userID
    const userMap = new Map<number, any>();

    forums.forEach(forum => {
      const userId = forum.userDetails?.pk_user_id;
      const userName = forum.userDetails?.employee_name;
      const courseId = forum.fk_course_id;
      const courseName = forum.course?.course_title;

      if (!userId || !userName) return; // Skip if user details are missing

      // Get forum replies
      const forumReplies = this.getForumReplies(forum, allReplies);
      
      // Skip forums with no replies 
      if (allReplies && forumReplies.length === 0) return;

      // Process replies
      const replyMap = this.processReplies(forumReplies, currentUserId);

      // Add user if not exists
      if (!userMap.has(userId)) {
        userMap.set(userId, {
          userID: userId,
          userName: userName,
          courseDetails: new Map<number, any>()  //can use {}
        });
      }

      // Get user and course details
      const user = userMap.get(userId);
      const courseMap = user.courseDetails;

      // Add course if not exists
      if (!courseMap.has(courseId)) {
        courseMap.set(courseId, {
          courseID: courseId,
          courseName: courseName,
          forumDetails: []
        });
      }

      // Add forum details to course
      const course = courseMap.get(courseId);
      course.forumDetails.push(this.createForumObject(forum, replyMap));
    });

    // Convert maps to arrays
    return Array.from(userMap.values()).map(user => ({
      userID: user.userID,
      userName: user.userName,
      courseDetails: Array.from(user.courseDetails.values())
    }));
  }

  /**
   * Format forums grouped by course and then by user
   * @param forums - Array of forum entities
   * @param currentUserId - Current user ID for tracking likes
   * @returns Formatted forum data grouped by course
   */
  formatForumsByCourse(forums: any[], currentUserId: number): any[] { //this function is used to format the forums by course in getting the forum based on the course
    const courseMap = new Map<number, any>();

    forums.forEach(forum => {
      const courseId = forum.fk_course_id;
      const courseName = forum.course?.course_title;
      const userId = forum.userDetails?.pk_user_id;
      const userName = forum.userDetails?.employee_name;

      if (!courseId || !courseName || !userId || !userName) return; // Skip if course or user details are missing

      // Process replies, get all replies for the forum and see if the current user has liked any of them
      const replyMap = this.processReplies(this.getForumReplies(forum), currentUserId);

      // Add course if not exists
      if (!courseMap.has(courseId)) {
        courseMap.set(courseId, {
          courseID: courseId,
          courseName: courseName,
          userDetails: new Map<number, any>()
        });
      }

      // Get course and user details
      const course = courseMap.get(courseId);
      const userMap = course.userDetails;

      // Add user if not exists
      if (!userMap.has(userId)) {
        userMap.set(userId, {
          userID: userId,
          userName: userName,
          forumDetails: []
        });
      }

      // Add forum details to user
      const user = userMap.get(userId);
      user.forumDetails.push(this.createForumObject(forum, replyMap));
    });

    // Convert maps to arrays
    return Array.from(courseMap.values()).map(course => ({
      courseID: course.courseID,
      courseName: course.courseName,
      userDetails: Array.from(course.userDetails.values())
    }));
  }

  /**
   * Format forums with custom replies - used for findRepliesByUserId
   * @param forums - Array of forum entities
   * @param currentUserId - Current user ID for tracking likes
   * @param allReplies - All replies to filter from
   * @returns Formatted forum data grouped by user
   */
  formatForumsByUserWithCustomReplies(forums: any[], currentUserId: number, allReplies: any[]): any[] { //If formatForumsByUser usually fetches replies internally, but you want to provide pre-fetched replies (like from a cache or optimized query), this method allows that.
    // Delegate to the main formatForumsByUser method with allReplies parameter
    return this.formatForumsByUser(forums, currentUserId, allReplies);
  }
}