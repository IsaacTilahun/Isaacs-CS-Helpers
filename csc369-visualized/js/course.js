/* What this course contains. The header, topic links and tests read from here. */
const COURSE = {
  "code": "csc369",
  "name": "Operating Systems",
  "math": true,
  "visualizations": [
    {
      "slug": "cpu-scheduling",
      "name": "CpuScheduling",
      "title": "CPU scheduling",
      "question": "Which job should the CPU run next?"
    },
    {
      "slug": "page-table",
      "name": "PageTable",
      "title": "Page table walk",
      "question": "How does a virtual address become a physical one?"
    },
    {
      "slug": "page-replacement",
      "name": "PageReplacement",
      "title": "Page replacement",
      "question": "When memory is full, which page should go?"
    },
    {
      "slug": "race-condition",
      "name": "RaceCondition",
      "title": "Race conditions and locks",
      "question": "How can two threads count to 2 and get 1?"
    },
    {
      "slug": "bounded-buffer",
      "name": "BoundedBuffer",
      "title": "Producer and consumer",
      "question": "How does a thread wait without wasting time?"
    },
    {
      "slug": "deadlock",
      "name": "Deadlock",
      "title": "Deadlock",
      "question": "How can every thread be waiting for another one?"
    },
    {
      "slug": "inodes",
      "name": "Inodes",
      "title": "Inodes and file blocks",
      "question": "How does a path turn into data on disk?"
    },
    {
      "slug": "journaling",
      "name": "Journaling",
      "title": "Crashes and journaling",
      "question": "What if the power goes out halfway through a write?"
    }
  ]
};
