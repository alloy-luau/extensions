-- Checks which server the plugin starts, against stand-in binaries on a
-- PATH of their own. `alloy lsp` is the server since alloy 0.3; a
-- machine with alloy 0.2 has alloy-lsp and an alloy with no `lsp`
-- command, and must still get a server.
--
-- Usage: nvim --headless -u NONE -l nvim/test/server.lua
local here = vim.fs.dirname(vim.fs.dirname(vim.fn.fnamemodify(arg[0], ":p")))
vim.opt.runtimepath:prepend(here)

local root = vim.fn.tempname()
-- No tool directory under this home, so PATH alone names the binaries.
vim.env.HOME = root
vim.g.alloy_roblox = false

local NEW_ALLOY = '[ "$1" = lsp ] && [ "$2" = --version ] && echo "alloy lsp 0.3.0" && exit 0\nexit 1\n'
local OLD_ALLOY = 'echo "error: unknown command" >&2\nexit 1\n'
local OLD_SERVER = 'echo "alloy-lsp 0.2.1 (alloy 0.2.1)"\n'

-- A folder of stand-ins.
local function machine(name, binaries)
  local dir = root .. "/" .. name
  vim.fn.mkdir(dir, "p")
  for file, body in pairs(binaries) do
    local path = dir .. "/" .. file
    vim.fn.writefile(vim.split("#!/bin/sh\n" .. body, "\n"), path)
    vim.uv.fs_chmod(path, 493) -- 0o755
  end
  return dir
end

local fresh = machine("fresh", { alloy = NEW_ALLOY })
local old = machine("old", { alloy = OLD_ALLOY, ["alloy-lsp"] = OLD_SERVER })
local mixed = machine("mixed", { alloy = NEW_ALLOY, ["alloy-lsp"] = OLD_SERVER })
local empty = machine("empty", {})

local notes = {}
vim.notify = function(text)
  notes[#notes + 1] = text
end

local alloy = require("alloy")

-- The first words of the command on a machine, with a `server.path`.
local function start(dir, path)
  vim.env.PATH = dir
  vim.g.alloy = { server = { path = path or "" } }
  local cmd = alloy.command(root)
  return cmd[1] .. (cmd[2] == "lsp" and " lsp" or "")
end

local cases = {
  -- alloy 0.3 on PATH and no alloy-lsp anywhere.
  { start(fresh), "alloy lsp" },
  -- An old alloy and its alloy-lsp: the old server starts as before.
  { start(old), "alloy-lsp" },
  -- A new alloy beside an alloy-lsp that an old install left behind.
  { start(mixed), "alloy lsp" },
  -- The setting names an old alloy-lsp file, then alloy.
  { start(empty, old .. "/alloy-lsp"), old .. "/alloy-lsp" },
  { start(empty, fresh .. "/alloy"), fresh .. "/alloy lsp" },
}
assert(#notes == 0, "a machine with a server got a notice: " .. table.concat(notes, "; "))

-- Nothing installed: the notice says how to install.
cases[#cases + 1] = { start(empty), "alloy lsp" }
assert(#notes == 1 and notes[1]:find("cargo install alloy-luau", 1, true), "no install notice")

for i, case in ipairs(cases) do
  assert(case[1] == case[2], ("case %d: got %s, want %s"):format(i, case[1], case[2]))
end

vim.fn.delete(root, "rf")
print(("server: %d cases, 0 failures\n"):format(#cases))
