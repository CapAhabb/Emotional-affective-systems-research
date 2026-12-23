# Development and Authorization Rules

**Document ID:** PC-005  
**Revision:** 0.1  
**Status:** DRAFT

## 1. Authorization states

Work must be classified before it begins:

- **Documentation-only:** create or revise documentation without changing application or engine code.
- **Read-only inspection:** inspect files, commits, configuration, or repository state without modifying them.
- **Test-only:** execute authorized tests without changing source code.
- **Code modification:** edit source, configuration, schemas, or runtime behavior.
- **Integration:** merge branches or combine workstreams.
- **Release:** create or publish release tags and artifacts.

## 2. Explicit authorization

Authorization for one category does not imply authorization for another. Specification approval, a test plan, a recommendation, or an audit finding does not authorize implementation.

## 3. Preservation

Do not modify inherited engine, observatory, wrapper, or experiment code while working on documentation unless the owner explicitly authorizes that change.

## 4. Reporting

Every handoff must state the repository, branch, commit, files read or changed, commands/tests executed, results, hashes where relevant, unresolved issues, and authorization state.

## 5. Stop conditions

Stop before any action that would exceed the granted authorization. Report the specific blocker rather than assuming permission.
