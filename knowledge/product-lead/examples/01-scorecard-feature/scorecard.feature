@scorecard @demo
Feature: Funding-readiness Scorecard
  A founder answers 8 questions and sees her score, stage, three things to fix
  and one recommended plan. Source: PRD Part VII #13. Scoring never changes
  when the Writer rephrases the fix lines.

  Background:
    Given the demo is running with SAMPLE data

  Rule: Score is points divided by 24, times 100, rounded

    Scenario Outline: Score maps to a Fanm Path stage
      Given a founder whose answers total <points> points
      When she finishes the Scorecard
      Then she sees a score of <score>
      And she sees the stage "<stage>"

      Examples:
        | points | score | stage          |
        | 0      | 0     | I. Idea        |
        | 5      | 21    | I. Idea        |
        | 6      | 25    | II. Launch     |
        | 12     | 50    | III. Loan-ready |
        | 18     | 75    | IV. Funded     |
        | 21     | 88    | IV. Funded     |
        | 22     | 92    | V. Scale       |
        | 24     | 100   | V. Scale       |

  Rule: The three fixes are the lowest-scoring questions, easiest fix first on ties

    Scenario: Ties are broken in the order 2, 3, 1, 4, 6, 7, 8, 5
      Given a founder who scored 0 on questions 1, 2, 3 and 5 and full marks on the rest
      When she finishes the Scorecard
      Then her three things to fix are questions 2, 3 and 1, in that order

    Scenario: "Prefer not to say" on credit counts as 1 point
      Given a founder who chose "Prefer not to say" for question 8
      When she finishes the Scorecard
      Then question 8 adds 1 point to her total

  Rule: Results never promise funding

    Scenario: The results screen makes no guarantee
      Given a founder with a score of 100
      When she sees her results
      Then the page does not say she will be funded
      And the only button is "Get my free matches"

    Scenario: Incomplete answers are not scored
      Given a founder who skipped question 4
      When she tries to see her results
      Then she is asked to choose an answer for question 4
      And no score is shown
