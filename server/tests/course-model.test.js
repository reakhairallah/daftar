const test = require('node:test');
const assert = require('node:assert/strict');
const Course = require('../models/Course');

const validCourse = {
  _id: ' csc443 ',
  title: ' Web Programming ',
  department: 'Computer Science & Mathematics',
  credits: 3,
};

test('course ids remain strings and an optional co-requisite refers to another course', async () => {
  const course = new Course(validCourse);
  await course.validate();
  assert.equal(course._id, 'CSC443');
  assert.equal(course.title, 'Web Programming');
  assert.equal(course.coRequisite, null);
  const linked = new Course({ ...validCourse, coRequisite: ' csc375 ' });
  await linked.validate();
  assert.equal(linked.coRequisite, 'CSC375');
  assert.equal(Course.schema.path('coRequisite').options.ref, 'Course');
  assert.equal(Course.schema.path('rating'), undefined);
});

test('missing required course data and invalid credits fail validation', async () => {
  for (const field of ['_id', 'title', 'department', 'credits']) {
    const values = { ...validCourse };
    delete values[field];
    await assert.rejects(new Course(values).validate(), (error) => Boolean(error.errors[field]));
  }
  for (const credits of [-1, 'invalid']) {
    await assert.rejects(new Course({ ...validCourse, credits }).validate(), (error) => Boolean(error.errors.credits));
  }
});
