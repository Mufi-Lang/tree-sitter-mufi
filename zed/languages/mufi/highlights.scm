[
  "as" "break" "case" "class" "const" "continue" "else" "end" "for"
  "foreach" "from" "fun" "if" "import" "in" "print" "pub" "return"
  "switch" "sym" "var" "while"
] @keyword

[(line_comment) (block_comment)] @comment
[(number) (imaginary_number)] @number
[(string) (multiline_string) (formatted_string)] @string
(escape_sequence) @string.escape
(interpolation) @embedded
(boolean) @boolean
(nil) @constant.builtin
[(self) (super)] @variable.special
(symbol (identifier) @string.special.symbol)
(default_pattern) @constant.builtin

(function_declaration name: (identifier) @function)
(method_declaration name: (identifier) @function)
(class_declaration name: (identifier) @type)
(class_declaration superclass: (identifier) @type)
(variable_declaration type: (identifier) @type)
(constant_declaration name: (identifier) @constant)
(parameters parameter: (identifier) @variable.parameter)
(member_expression property: (identifier) @property)
(call_expression function: (identifier) @function)
(call_expression function: (member_expression property: (identifier) @function))
(dictionary_entry key: (identifier) @property)

[
  "=" "+=" "-=" "*=" "/=" "?" "=>" "or" "and" "bor" "|" "bxor"
  "band" "&" "==" "!=" "<" "<=" ">" ">=" "shl" "shr" "+" "-"
  ".." "..=" "*" "/" "%" ".*" "./" "*." "/." "^" ".^" "^."
  "!" "bnot" "~" "++" "--"
] @operator

["(" ")" "[" "]" "{" "}"] @punctuation.bracket
["." "," ";" ":"] @punctuation.delimiter
["#" "@"] @punctuation.special

((line_comment) @comment.doc
  (#match? @comment.doc "^//(/([^/]|$)|!)"))
