# Canonical Model Boundary

**Status:** Current locked project scope. Implementation conformance must be verified independently.

## State space

The model consists of three paired axes, X, Y, and Z. Each axis has two independent unipolar coordinates:

`E(t) = [e(+X), e(-X), e(+Y), e(-Y), e(+Z), e(-Z)] ∈ [0,1]^6`

The six adaptive baselines are:

`B(t) = [b(+X), b(-X), b(+Y), b(-Y), b(+Z), b(-Z)] ∈ [0,1]^6`

## Independence and non-cancellation

Opposing coordinates are not signed components of one scalar. They are independent activations. For example, simultaneous activation of `+X = 0.85` and `-X = 0.75` represents substantial co-activation/conflict; it must not be reduced to net activation `0.10`.

## Baseline interpretation

Each coordinate has its own adaptive baseline. The baseline is that coordinate's local reference level; displacement is evaluated relative to its own baseline. Baseline migration, normalization, decay, inertia, ramping, attractor stiffness, reinforcement, and dwell behavior require explicit equations, parameter definitions, boundary conditions, and tests in the detailed engine specification.

## Scope exclusions

- No 12-dimensional expansion.
- No RASS.
- No observer implementation inside the canonical engine.
- Model-generated interpretation is not direct evidence for state changes.

## Evidence discipline

This document records a project design decision. It does not establish that the six-coordinate model is a validated model of human emotion, that its equations are complete, or that any current engine implementation conforms.