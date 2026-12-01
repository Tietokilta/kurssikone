{
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    systems.url = "github:nix-systems/default";
  };

  outputs =
    {
      self,
      nixpkgs,
      systems,
      ...
    }@inputs:
    let
      supportedSystems = builtins.filter (system: system != "x86_64-darwin") (import systems);
      forEachSystem = nixpkgs.lib.genAttrs supportedSystems;
    in
    {
      devShells = forEachSystem (
        system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
          # Keep on the Node major in package.json's devEngines
          nodejs = pkgs.nodejs_24;
        in
        {
          default = pkgs.mkShell {
            buildInputs = [
              nodejs
              # Runs the packageManager version from package.json
              pkgs.pnpm
            ];
          };
        }
      );
    };
}
