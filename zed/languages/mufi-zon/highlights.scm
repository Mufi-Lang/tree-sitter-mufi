(comment) @comment

[
  (string)
  (multiline_string)
  (character)
] @string

(escape_sequence) @string.escape
(integer) @number
(float) @number
(boolean) @boolean
"null" @constant.builtin

(field_expression
  member: (identifier) @constant)

(field_initializer
  (identifier) @property)

["{" "}" "[" "]" "(" ")"] @punctuation.bracket
["." ","] @punctuation.delimiter
["=" "-" "+"] @operator
