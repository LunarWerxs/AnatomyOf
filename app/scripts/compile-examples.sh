#!/usr/bin/env bash
# Runs every example past its language's own compiler or parser.
#
#   bash scripts/compile-examples.sh          from app/, needs Bun; everything else is optional
#   ONLY=swift bash scripts/compile-examples.sh   just one
#
# The site teaches with these files, so a line that does not compile teaches something false, and
# reading them is not enough to notice (.github/workflows/examples.yml runs this in the cloud).
# HTML, GML and Batch have no compiler to ask here. Most examples are only parsed or compiled, not run: some of them wait for input or draw windows.
set -u
cd "$(dirname "$0")/.." || exit 1
EX=$(mktemp -d)
trap 'rm -rf "$EX"' EXIT
bun run scripts/extract-examples.ts "$EX" || exit 1

checked=0 failed=0 skipped=""
# macOS has no `timeout`; the CI job has its own limit.
limit=$(command -v timeout >/dev/null 2>&1 && echo "timeout 300")

# check <id> <tool that must exist> <command, run in the example's own folder>
check() {
  local id=$1 tool=$2 command=$3 variant log="$EX/log"
  if [ -n "${ONLY:-}" ] && [ "$ONLY" != "$id" ]; then return; fi
  if ! command -v "$tool" >/dev/null 2>&1; then
    skipped="$skipped $id($tool)"
    return
  fi
  for variant in minimal verbose; do
    checked=$((checked + 1))
    if ! (cd "$EX/$id/$variant" && $limit bash -c "$command") >"$log" 2>&1 </dev/null; then
      failed=$((failed + 1))
      echo "FAIL $id/$variant"
      head -12 "$log" | cut -c1-200 | sed 's/^/     /'
    fi
  done
}

in_docker() { echo "docker run --rm -v \"\$PWD\":/w -w /w $1"; }

DOTNET_PROJECT='<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net$(dotnet --version | cut -d. -f1).0</TargetFramework>EXTRA</PropertyGroup></Project>'
dotnet_build() { # <source> <project file> <extra properties>
  echo "mkdir p && cp example.$1 p/Program.$1 && cd p && echo \"$(echo "${DOTNET_PROJECT/EXTRA/$3}" | sed 's/"/\\"/g')\" > $2 && dotnet build -v q --nologo"
}

check ada gnatmake 'gnatmake -gnatc -gnat2022 example.adb'
check assembly nasm 'nasm -felf32 example.asm -o e.o && ld -m elf_i386 e.o -o e && ./e | grep -q .'
check awk gawk 'gawk --lint=fatal -f example.awk </dev/null'
check bash bash 'bash -n example.sh'
check c gcc 'gcc -std=c17 -fsyntax-only -Wall example.c'
check ci python3 'python3 -c "import yaml; yaml.safe_load(open(\"example.yml\"))"'
# The verbose example requires a sibling namespace, as a real project file would.
check clojure docker "mkdir my_app; echo '(ns my-app.utils) (defn helper-fn [& _])' > my_app/utils.clj; $(in_docker clojure:temurin-21-tools-deps) clojure -Sdeps '{:paths [\".\"]}' -M example.clj"
check cobol cobc 'cobc -fixed -fsyntax-only example.cbl'
check commonlisp sbcl 'sbcl --script example.lisp'
check cpp g++ 'g++ -std=c++20 -fsyntax-only -Wall example.cpp'
check csharp dotnet "$(dotnet_build cs p.csproj '<ImplicitUsings>enable</ImplicitUsings><Nullable>enable</Nullable>')"
check css npx 'npx --yes lightningcss-cli@1 example.css -o out.css'
check dart docker "$(in_docker dart:stable) dart format --output=none example.dart"
check elixir elixir 'elixir -e "Code.string_to_quoted!(File.read!(\"example.ex\"))"'
check erlang erlc 'm=$(grep -oE "^-module\([a-z_0-9]+" example.erl | cut -d"(" -f2); cp example.erl "$m.erl"; erlc "$m.erl"'
check fortran gfortran 'gfortran -fsyntax-only example.f90'
check github bash 'bash -n example.sh'
check go go 'go vet example.go'
check groovy docker "$(in_docker groovy:4.0) groovy example.groovy"
check haskell ghc 'ghc -fno-code example.hs'
check java javac 'n=$(grep -oE "public (final |abstract )?(class|record|interface|enum) [A-Za-z]+" example.java | head -1 | awk "{print \$NF}"); mkdir j; cp example.java "j/${n:-Main}.java"; javac -d j "j/${n:-Main}.java"'
check javascript node 'cp example.js e.mjs; node --check e.mjs || node --check example.js'
check julia julia 'julia -e "x = Meta.parseall(read(\"example.jl\", String)); any(e -> e isa Expr && e.head in (:error, :incomplete), x.args) && exit(1)"'
check kotlin kotlinc 'kotlinc example.kt -d out'
check lua luac5.4 'luac5.4 -p example.lua'
check matlab docker "f=\$(grep -m1 -oE '^function .*' example.m | sed -E 's/^function +([^=]*= *)?([A-Za-z0-9_]+).*/\\2/'); mv example.m \$f.m; $(in_docker gnuoctave/octave:9.2.0) octave-cli --eval \"nargin('\$f')\""
check nim nim 'nim check --hints:off example.nim'
# Foundation only exists on a Mac.
check objectivec "$([ "$(uname)" = Darwin ] && echo clang || echo macOS)" 'clang -fobjc-arc -fsyntax-only example.m'
check ocaml ocamlfind 'ocamlfind ocamlopt -package str,unix -c example.ml'
check pascal fpc 'fpc -Mobjfpc -Sh -s example.pas'
check perl perl 'perl -c example.pl'
check php php 'php -l example.php'
check powershell pwsh 'pwsh -NoProfile -c "\$e = \$null; [void][System.Management.Automation.Language.Parser]::ParseFile((Resolve-Path example.ps1), [ref]\$null, [ref]\$e); if (\$e) { \$e | Out-String; exit 1 }"'
check prolog swipl 'swipl -q -g halt -t halt example.pl 2>&1 | tee e; ! grep -qi "error" e'
check python python3 'python3 -m py_compile example.py'
check r Rscript 'Rscript -e "invisible(parse(\"example.r\"))"'
check ruby ruby 'ruby -c example.rb'
check rust rustc 'rustc --edition 2021 --emit=metadata -o e.rmeta example.rs'
check scala docker "$(in_docker virtuslab/scala-cli) compile --server=false example.scala"
check solidity npx 'cp example.sol e.sol; npx --yes solc@0.8.30 --bin e.sol'
check sql docker 'docker run --rm -i -e POSTGRES_PASSWORD=x -v "$PWD":/w postgres:17 bash -c "(docker-entrypoint.sh postgres >/dev/null 2>&1 &) ; until pg_isready -q -h 127.0.0.1; do sleep 1; done; psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -f /w/example.sql"'
check svelte npm 'npm i --silent --no-save svelte@5 && node -e "require(\"svelte/compiler\").compile(require(\"fs\").readFileSync(\"example.svelte\", \"utf8\"), {})"'
check swift swiftc 'swiftc -typecheck example.swift'
check typescript npx 'npx --yes -p typescript@5 tsc --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --skipLibCheck example.ts'
check vbnet dotnet "$(dotnet_build vb p.vbproj '')"
check wasm wat2wasm 'wat2wasm example.wat -o /dev/null'
check zig python3 'python3 -m ziglang build-exe example.zig -femit-bin=e && ./e'

echo "$checked examples checked, $failed failed${skipped:+, no toolchain for:$skipped}"
[ "$checked" -gt 0 ] && [ "$failed" -eq 0 ]
