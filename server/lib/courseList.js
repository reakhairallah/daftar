const sortFields = {
  rating: { 'summary.rating': -1 },
  difficulty: { 'summary.difficulty': 1 },
  hours: { 'summary.hours': 1 },
  count: { 'summary.count': -1 },
};

function queryText(query, key, maxLength) {
  const value = query[key];
  if (value === undefined) return '';
  if (typeof value !== 'string' || value.length > maxLength) {
    const error = new Error(`Invalid ${key} parameter`);
    error.status = 400;
    throw error;
  }
  return value.trim();
}

function buildCourseListPipeline(query = {}) {
  const search = queryText(query, 'q', 100);
  const department = queryText(query, 'department', 120);
  const sort = queryText(query, 'sort', 20) || 'rating';
  if (!Object.hasOwn(sortFields, sort)) {
    const error = new Error('Sort must be rating, difficulty, hours, or count');
    error.status = 400;
    throw error;
  }

  const filter = {};
  if (search) {
    // Treat punctuation as search text rather than as a regular expression.
    const literalSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { _id: { $regex: literalSearch, $options: 'i' } },
      { title: { $regex: literalSearch, $options: 'i' } },
    ];
  }
  if (department) filter.department = department;

  return [
    { $match: filter },
    {
      $lookup: {
        from: 'reviews',
        localField: '_id',
        foreignField: 'courseCode',
        pipeline: [{
          $group: {
            _id: null,
            count: { $sum: 1 },
            rating: { $avg: '$rating' },
            difficulty: { $avg: '$difficulty' },
            hours: { $avg: '$hoursPerWeek' },
            again: { $avg: { $cond: ['$wouldTakeAgain', 100, 0] } },
          },
        }],
        as: 'reviewSummary',
      },
    },
    {
      $set: {
        summary: {
          $ifNull: [
            { $arrayElemAt: ['$reviewSummary', 0] },
            { count: 0, rating: null, difficulty: null, hours: null, again: null },
          ],
        },
      },
    },
    { $set: { hasReviews: { $gt: ['$summary.count', 0] } } },
    // A course without reviews is not an easy course or a zero-rated course.
    { $sort: { hasReviews: -1, ...sortFields[sort], _id: 1 } },
    {
      $project: {
        _id: 1,
        id: '$_id',
        code: '$_id',
        title: 1,
        department: 1,
        credits: 1,
        coRequisite: 1,
        'summary.count': 1,
        'summary.rating': 1,
        'summary.difficulty': 1,
        'summary.hours': 1,
        'summary.again': 1,
      },
    },
  ];
}

module.exports = { buildCourseListPipeline };
