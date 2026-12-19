#include "tree_sitter/parser.h"

enum TokenType { BLOCK_COMMENT, FORMAT_TEXT };

void *tree_sitter_mufi_external_scanner_create(void) { return NULL; }
void tree_sitter_mufi_external_scanner_destroy(void *payload) { (void)payload; }

unsigned tree_sitter_mufi_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_mufi_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
  (void)payload;
  (void)buffer;
  (void)length;
}

bool tree_sitter_mufi_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  (void)payload;
  if (valid_symbols[FORMAT_TEXT]) {
    bool consumed = false;
    while (!lexer->eof(lexer) && lexer->lookahead != '"' &&
           lexer->lookahead != '\\' && lexer->lookahead != '{') {
      lexer->advance(lexer, false);
      consumed = true;
    }
    if (consumed) {
      lexer->result_symbol = FORMAT_TEXT;
      return true;
    }
  }
  if (!valid_symbols[BLOCK_COMMENT]) return false;

  while (lexer->lookahead == ' ' || lexer->lookahead == '\t' ||
         lexer->lookahead == '\r' || lexer->lookahead == '\n') {
    lexer->advance(lexer, true);
  }
  if (lexer->lookahead != '/') return false;
  lexer->advance(lexer, false);
  if (lexer->lookahead != '#') return false;
  lexer->advance(lexer, false);

  unsigned depth = 1;
  while (depth && !lexer->eof(lexer)) {
    int32_t current = lexer->lookahead;
    lexer->advance(lexer, false);
    if (current == '/' && lexer->lookahead == '#') {
      depth++;
      lexer->advance(lexer, false);
    } else if (current == '#' && lexer->lookahead == '/') {
      depth--;
      lexer->advance(lexer, false);
    }
  }
  lexer->result_symbol = BLOCK_COMMENT;
  return true;
}
