/// <reference types="tree-sitter-cli/dsl" />

const PREC = {
  assignment: 1, conditional: 2, or: 3, and: 4, bor: 5, bxor: 6,
  band: 7, equality: 8, comparison: 9, shift: 10, term: 11,
  range: 12, factor: 13, exponent: 14, unary: 15, postfix: 16,
};

function commaList(rule) {
  return seq(rule, repeat(seq(",", rule)));
}

function binary($, operators, precedence, associate = prec.left) {
  return associate(precedence, seq(
    field("left", $._expression),
    field("operator", operators.length === 1 ? operators[0] : choice(...operators)),
    field("right", $._expression),
  ));
}

module.exports = grammar({
  name: "mufi",

  extras: $ => [/\s/, $.line_comment, $.block_comment],
  externals: $ => [$.block_comment, $._format_text],
  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._declaration, $._statement)),

    _declaration: $ => choice(
      $.variable_declaration, $.constant_declaration, $.symbol_declaration,
      $.function_declaration, $.class_declaration, $.import_statement, $.from_import_statement,
    ),
    variable_declaration: $ => seq(
      optional("pub"), "var", field("name", $.identifier),
      optional(seq(":", field("type", $.identifier))),
      optional(seq("=", field("value", $._expression))), ";",
    ),
    constant_declaration: $ => seq(
      optional("pub"), "const", field("name", $.identifier), "=", field("value", $._expression), ";",
    ),
    symbol_declaration: $ => seq(optional("pub"), "sym", commaList(field("name", $.identifier)), ";"),
    function_declaration: $ => seq(
      optional("pub"), "fun", field("name", $.identifier),
      field("parameters", $.parameters), field("body", $.block),
    ),
    parameters: $ => seq("(", optional(commaList(field("parameter", $.identifier))), ")"),
    class_declaration: $ => seq(
      optional("pub"), "class", field("name", $.identifier),
      optional(seq("<", field("superclass", $.identifier))),
      "{", repeat($.method_declaration), "}",
    ),
    method_declaration: $ => seq(
      field("name", $.identifier), field("parameters", $.parameters), field("body", $.block),
    ),
    import_statement: $ => seq(
      "import", field("module", $._module), optional(seq("as", field("alias", $.identifier))), ";",
    ),
    from_import_statement: $ => seq(
      "from", field("module", $._module), "import", commaList(field("name", $.identifier)), ";",
    ),
    _module: $ => choice($.identifier, $.string),

    _statement: $ => choice(
      $.block, $.expression_statement, $.print_statement, $.return_statement,
      $.break_statement, $.continue_statement, $.if_statement, $.while_statement,
      $.for_statement, $.foreach_statement, $.switch_statement,
    ),
    block: $ => prec(1, seq("{", repeat(choice($._declaration, $._statement)), "}")),
    expression_statement: $ => seq($._expression, ";"),
    print_statement: $ => seq("print", $._expression, ";"),
    return_statement: $ => seq("return", optional($._expression), ";"),
    break_statement: _ => seq("break", ";"),
    continue_statement: _ => seq("continue", ";"),
    if_statement: $ => prec.right(seq(
      "if", "(", field("condition", $._expression), ")",
      field("consequence", $._statement), optional(seq("else", field("alternative", $._statement))),
    )),
    while_statement: $ => seq(
      "while", "(", field("condition", $._expression), ")", field("body", $._statement),
    ),
    for_statement: $ => seq(
      "for", "(", choice(field("initializer", $.variable_declaration), seq(optional(field("initializer", $._expression)), ";")),
      optional(field("condition", $._expression)), ";",
      optional(field("update", $._expression)), ")", field("body", $._statement),
    ),
    foreach_statement: $ => seq(
      "foreach", "(", field("variable", $.identifier), "in", field("collection", $._expression),
      ")", field("body", $._statement),
    ),
    switch_statement: $ => seq(
      "switch", "(", field("value", $._expression), ")", "{", repeat($.case_clause), "}",
    ),
    case_clause: $ => prec.right(1, seq(
      optional("case"), field("pattern", choice($.default_pattern, $._tight_expression)),
      "=>", field("body", choice($.block, $._expression)), optional(","),
    )),
    default_pattern: _ => "_",

    _expression: $ => choice(
      $._tight_expression, $.assignment_expression, $.conditional_expression,
      $.binary_expression,
    ),
    _tight_expression: $ => choice(
      $._primary_expression, $.unary_expression, $.postfix_expression, $.call_expression,
      $.member_expression, $.subscript_expression, $.range_expression, $.arithmetic_expression,
    ),
    _primary_expression: $ => choice(
      $.identifier, $.number, $.imaginary_number, $.string, $.multiline_string, $.formatted_string,
      $.boolean, $.nil, $.self, $.super, $.symbol, $.parenthesized_expression,
      $.vector, $.brace_vector, $.dictionary, $.item_expression,
    ),
    assignment_expression: $ => prec.right(PREC.assignment, seq(
      field("left", choice($.identifier, $.member_expression, $.subscript_expression)),
      field("operator", choice("=", "+=", "-=", "*=", "/=")), field("right", $._expression),
    )),
    conditional_expression: $ => prec.right(PREC.conditional, seq(
      field("condition", $._expression), "?", field("consequence", $._expression),
      ":", field("alternative", $._expression),
    )),
    binary_expression: $ => choice(
      binary($, ["or"], PREC.or, prec.right),
      binary($, ["and"], PREC.and, prec.right),
      binary($, ["bor", "|"], PREC.bor),
      binary($, ["bxor"], PREC.bxor),
      binary($, ["band", "&"], PREC.band),
      binary($, ["==", "!="], PREC.equality),
      binary($, ["<", "<=", ">", ">="], PREC.comparison),
      binary($, ["shl", "shr"], PREC.shift),
      binary($, ["+", "-", "=>"], PREC.term),
    ),
    range_expression: $ => prec.left(PREC.range, seq(
      field("left", $._expression), field("operator", choice("..", "..=")),
      field("right", $._expression),
    )),
    arithmetic_expression: $ => choice(
      binary($, ["*", "/", "%", ".*", "./", "*.", "/."], PREC.factor),
      binary($, ["^", ".^", "^."], PREC.exponent),
    ),
    unary_expression: $ => prec(PREC.unary, seq(
      field("operator", choice("-", "!", "bnot", "~")), field("operand", $._expression),
    )),
    postfix_expression: $ => prec.left(PREC.postfix, seq(
      field("operand", $.identifier), field("operator", choice("++", "--")),
    )),
    call_expression: $ => prec.left(PREC.postfix, seq(
      field("function", $._expression), field("arguments", $.arguments),
    )),
    arguments: $ => seq("(", optional(commaList($._expression)), ")"),
    member_expression: $ => prec.left(PREC.postfix, seq(
      field("object", $._expression), ".", field("property", $.identifier),
    )),
    subscript_expression: $ => prec.left(PREC.postfix, seq(
      field("object", $._expression), "[", field("index", $._index),
      optional(seq(",", field("index", $._index))), "]",
    )),
    _index: $ => choice($._bound, $.slice),
    _bound: $ => choice($._expression, $.end_bound),
    slice: $ => seq(field("start", $._bound), ":", field("end", $._bound)),
    end_bound: $ => seq("end", optional(seq("-", $._tight_expression))),
    parenthesized_expression: $ => seq("(", $._expression, ")"),
    vector: $ => seq("[", optional(commaList($._expression)), "]"),
    brace_vector: $ => seq("{", optional(commaList($._expression)), "}"),
    dictionary: $ => seq("#", "{", optional(seq(commaList($.dictionary_entry), optional(","))), "}"),
    dictionary_entry: $ => seq(field("key", choice($.identifier, $.string)), ":", field("value", $._expression)),
    item_expression: $ => seq(".", "item"),

    identifier: _ => /[a-zA-Z_][a-zA-Z_0-9]*/,
    number: _ => /[0-9]+(\.[0-9]+)?/,
    imaginary_number: _ => /[0-9]+(\.[0-9]+)?([+-][0-9]+(\.[0-9]+)?)?i/,
    boolean: _ => choice("true", "false"),
    nil: _ => "nil",
    self: _ => "self",
    super: _ => "super",
    symbol: $ => seq("@", $.identifier),
    string: _ => token(seq('"', repeat(choice(/[^"\\]/, /\\[\s\S]/)), '"')),
    multiline_string: _ => choice(
      /`[^`]*`/,
      /"""([^"]|"{1,2}[^"])*"""/,
    ),
    formatted_string: $ => seq('f"', repeat(choice(
      $._format_text, token.immediate("{{"), $.escape_sequence, $.interpolation,
    )), token.immediate('"')),
    interpolation: $ => seq(token.immediate("{"), optional($._expression), "}"),
    escape_sequence: _ => token.immediate(/\\[\s\S]/),
    line_comment: _ => token(seq("//", /[^\r\n]*/)),
  },
});
