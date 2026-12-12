//go:build !windows && !linux && !darwin

package main

import "errors"

func NewInjector() (Injector, error) { return nil, errors.New("this system is not supported yet") }
