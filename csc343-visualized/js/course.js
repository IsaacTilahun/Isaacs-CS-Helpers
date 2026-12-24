/* What this course contains. The header, topic links and tests read from here. */
const COURSE = {
  "code": "csc343",
  "name": "Introduction to Databases",
  "math": true,
  "visualizations": [
    {
      "slug": "relational-algebra",
      "name": "RelationalAlgebra",
      "title": "Relational algebra",
      "question": "In what order does a query tree run?"
    },
    {
      "slug": "joins",
      "name": "Joins",
      "title": "Joins",
      "question": "Which rows survive a join?"
    },
    {
      "slug": "group-by",
      "name": "GroupBy",
      "title": "GROUP BY and HAVING",
      "question": "In what order does SQL run its clauses?"
    },
    {
      "slug": "subqueries",
      "name": "Subqueries",
      "title": "Subqueries",
      "question": "When does the inner query run?"
    },
    {
      "slug": "foreign-keys",
      "name": "ForeignKeys",
      "title": "Foreign keys",
      "question": "What happens to the rows that point at a deleted row?"
    },
    {
      "slug": "bcnf",
      "name": "Bcnf",
      "title": "BCNF decomposition",
      "question": "How do you split a table so each fact is stored once?"
    }
  ]
};
